import { IVolume } from '@/types/volume';
import { fetchArticle } from '@/services/article';

export const MAX_RECOMMENDED_ARTICLES = 5;

export interface IRecommendedArticle {
  id: number;
  title: string;
}

/**
 * Pick up to `max` paper IDs at random from the volume, excluding the current article.
 * Uses a partial Fisher-Yates shuffle; `random` is injectable for deterministic tests.
 */
export function pickRandomPaperIds(
  volume: Pick<IVolume, 'articles'> | null | undefined,
  currentArticleId: number | string,
  max: number = MAX_RECOMMENDED_ARTICLES,
  random: () => number = Math.random
): number[] {
  const currentId = String(currentArticleId);
  const candidates = Array.from(
    new Set(
      (volume?.articles ?? [])
        .map(article => article?.paperid)
        .filter((paperid): paperid is number => Boolean(paperid) && String(paperid) !== currentId)
    )
  );

  const count = Math.min(max, candidates.length);
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (candidates.length - i));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  return candidates.slice(0, count);
}

/**
 * Fetch up to MAX_RECOMMENDED_ARTICLES random articles from the same volume as the
 * current article. Never throws: failed fetches are dropped, so the result may be shorter
 * (or empty, in which case the sidebar block is hidden).
 */
export async function fetchRecommendedArticles(
  volume: IVolume | null | undefined,
  currentArticleId: number | string,
  rvcode: string
): Promise<IRecommendedArticle[]> {
  const paperIds = pickRandomPaperIds(volume, currentArticleId);
  if (paperIds.length === 0) return [];

  const articles = await Promise.all(
    paperIds.map(paperid => fetchArticle(String(paperid), rvcode).catch(() => null))
  );

  return articles.flatMap(article =>
    article?.id && article.title ? [{ id: article.id, title: article.title }] : []
  );
}
