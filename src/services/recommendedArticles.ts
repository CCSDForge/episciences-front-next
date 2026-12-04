import { API_PATHS } from '@/config/api';
import { logger } from '@/lib/logger';
import { IVolume } from '@/types/volume';
import { CACHE_TTL } from '@/utils/cache-ttl';
import { getJournalApiUrl } from '@/utils/env-loader';
import { fetchWithRetry } from '@/utils/fetch-with-retry';

const log = logger.child({ service: 'recommended-articles' });

export const MAX_RECOMMENDED_ARTICLES = 5;

/** Upper bound on search hits fetched for one volume (hits include abstracts). */
const MAX_SEARCH_HITS = 100;

/**
 * The block is secondary content rendered in the same pass as the article page:
 * a single short attempt, so a slow or failing API cannot hold the page back.
 */
const RECOMMENDED_FETCH_OPTIONS = { maxRetries: 0, timeout: 3000 };

export interface IRecommendedArticle {
  id: number;
  title: string;
}

interface SearchHit {
  docid?: number | string;
  paper_title_t?: unknown;
}

/**
 * Pick up to `max` items at random (partial Fisher-Yates shuffle, input left untouched).
 * `random` is injectable for deterministic tests.
 */
export function pickRandom<T>(
  items: readonly T[],
  max: number = MAX_RECOMMENDED_ARTICLES,
  random: () => number = Math.random
): T[] {
  const pool = [...items];
  const count = Math.min(max, pool.length);
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

/**
 * Map each docid of the volume to its paperid. Search hits are keyed by docid
 * (the last segment of the paper `@id`), while article URLs use the paperid.
 */
function mapDocidToPaperid(volume: IVolume): Map<string, number> {
  const map = new Map<string, number>();
  for (const article of volume.articles ?? []) {
    const docid = article?.['@id']?.split('/').pop();
    if (docid && article.paperid) map.set(docid, article.paperid);
  }
  return map;
}

/** Solr returns `paper_title_t` as an array of strings; keep the first non-blank one. */
function readTitle(value: unknown): string | null {
  const candidates = Array.isArray(value) ? value : [value];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim() !== '') return candidate.trim();
  }
  return null;
}

/**
 * Fetch up to MAX_RECOMMENDED_ARTICLES random articles from the same volume as the
 * current article, with their titles, in a single search API request.
 * Never throws: on failure the result is empty and the sidebar block is hidden.
 */
export async function fetchRecommendedArticles(
  volume: IVolume | null | undefined,
  currentArticleId: number | string,
  rvcode: string,
  random: () => number = Math.random
): Promise<IRecommendedArticle[]> {
  if (!volume?.id) return [];

  const docidToPaperid = mapDocidToPaperid(volume);
  const currentId = String(currentArticleId);
  const hasCandidates = [...docidToPaperid.values()].some(id => String(id) !== currentId);
  if (!hasCandidates) return [];

  const params = new URLSearchParams({
    terms: '*', // required by the API: an empty value is rejected
    rvcode,
    'volume_id[]': String(volume.id),
    page: '1',
    itemsPerPage: String(Math.min(docidToPaperid.size, MAX_SEARCH_HITS)),
  });

  try {
    const response = await fetchWithRetry(
      `${getJournalApiUrl(rvcode)}${API_PATHS.search}?${params}`,
      {
        next: {
          revalidate: CACHE_TTL.articles,
          tags: ['articles', `articles-${rvcode}`, `volume-${volume.id}`],
        },
      },
      RECOMMENDED_FETCH_OPTIONS
    );
    const data = await response.json();
    const hits: SearchHit[] = Array.isArray(data?.['hydra:member']) ? data['hydra:member'] : [];

    const candidates = hits.flatMap(hit => {
      const paperid = docidToPaperid.get(String(hit?.docid));
      const title = readTitle(hit?.paper_title_t);
      return paperid && title && String(paperid) !== currentId ? [{ id: paperid, title }] : [];
    });
    const unique = [...new Map(candidates.map(article => [article.id, article])).values()];

    return pickRandom(unique, MAX_RECOMMENDED_ARTICLES, random);
  } catch (error) {
    log.warn(`Recommended articles skipped for volume ${volume.id}`, { error: String(error) });
    return [];
  }
}
