import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  pickRandom,
  fetchRecommendedArticles,
  MAX_RECOMMENDED_ARTICLES,
} from '../recommendedArticles';
import { IVolume } from '@/types/volume';

const mockFetchWithRetry = vi.fn();
vi.mock('@/utils/fetch-with-retry', () => ({
  fetchWithRetry: (...args: unknown[]) => mockFetchWithRetry(...args),
}));
vi.mock('@/utils/env-loader', () => ({
  getJournalApiUrl: (rvcode: string) => `https://api.test/${rvcode}`,
}));

/** Volume whose papers have docid = paperid + 1000. */
const volumeWith = (paperids: number[], id = 42): IVolume =>
  ({
    id,
    num: '1',
    downloadLink: '',
    articles: paperids.map(paperid => ({
      '@id': `/api/papers/${paperid + 1000}`,
      '@type': 'Paper',
      paperid,
    })),
  }) as IVolume;

const hit = (paperid: number, title: unknown = [`Title ${paperid}`]) => ({
  docid: paperid + 1000,
  paper_title_t: title,
});

const searchResponse = (hits: unknown[]) => ({
  json: async () => ({ 'hydra:member': hits }),
});

const byId = (a: { id: number }, b: { id: number }) => a.id - b.id;

describe('pickRandom', () => {
  it('returns at most `max` distinct items without mutating the input', () => {
    const items = [1, 2, 3, 4, 5, 6, 7];
    const picked = pickRandom(items, 3);
    expect(picked).toHaveLength(3);
    expect(new Set(picked).size).toBe(3);
    expect(items).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('returns every item when there are fewer than `max`', () => {
    expect(pickRandom([1, 2], 5).sort((a, b) => a - b)).toEqual([1, 2]);
    expect(pickRandom([], 5)).toEqual([]);
  });

  it('uses the injected random source', () => {
    // random() = 0 keeps the original order
    expect(pickRandom([1, 2, 3, 4], 2, () => 0)).toEqual([1, 2]);
    // random() close to 1 swaps with the last remaining candidate
    expect(pickRandom([1, 2, 3, 4], 2, () => 0.999)).toEqual([4, 1]);
  });
});

describe('fetchRecommendedArticles', () => {
  beforeEach(() => {
    mockFetchWithRetry.mockReset();
  });

  it('returns [] without fetching when there is nothing to recommend', async () => {
    expect(await fetchRecommendedArticles(null, 1, 'jtest')).toEqual([]);
    expect(await fetchRecommendedArticles(volumeWith([1]), 1, 'jtest')).toEqual([]);
    expect(mockFetchWithRetry).not.toHaveBeenCalled();
  });

  it('makes a single short search request filtered on the volume', async () => {
    mockFetchWithRetry.mockResolvedValue(searchResponse([]));

    await fetchRecommendedArticles(volumeWith([1, 2, 3]), 1, 'jtest');

    expect(mockFetchWithRetry).toHaveBeenCalledTimes(1);
    const [url, init, retryOptions] = mockFetchWithRetry.mock.calls[0];
    const parsed = new URL(url);
    expect(`${parsed.origin}${parsed.pathname}`).toBe('https://api.test/jtest/search/');
    expect(parsed.searchParams.get('terms')).toBe('*');
    expect(parsed.searchParams.get('rvcode')).toBe('jtest');
    expect(parsed.searchParams.getAll('volume_id[]')).toEqual(['42']);
    expect(parsed.searchParams.get('itemsPerPage')).toBe('3');
    expect(init.next.tags).toEqual(expect.arrayContaining(['articles-jtest', 'volume-42']));
    expect(retryOptions.maxRetries).toBe(0);
    expect(retryOptions.timeout).toBeLessThanOrEqual(3000);
  });

  it('caps itemsPerPage for very large volumes', async () => {
    mockFetchWithRetry.mockResolvedValue(searchResponse([]));
    const paperids = Array.from({ length: 250 }, (_, i) => i + 1);

    await fetchRecommendedArticles(volumeWith(paperids), 1, 'jtest');

    const url = new URL(mockFetchWithRetry.mock.calls[0][0]);
    expect(url.searchParams.get('itemsPerPage')).toBe('100');
  });

  it('maps search docids back to paperids and excludes the current article', async () => {
    mockFetchWithRetry.mockResolvedValue(searchResponse([hit(1), hit(2), hit(3)]));

    const result = await fetchRecommendedArticles(volumeWith([1, 2, 3]), '1', 'jtest');

    expect(result.sort(byId)).toEqual([
      { id: 2, title: 'Title 2' },
      { id: 3, title: 'Title 3' },
    ]);
  });

  it('caps the result at MAX_RECOMMENDED_ARTICLES without duplicates', async () => {
    const paperids = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    mockFetchWithRetry.mockResolvedValue(searchResponse([...paperids, 2, 3].map(id => hit(id))));

    const result = await fetchRecommendedArticles(volumeWith(paperids), 9, 'jtest');

    expect(result).toHaveLength(MAX_RECOMMENDED_ARTICLES);
    expect(new Set(result.map(article => article.id)).size).toBe(result.length);
    expect(result.map(article => article.id)).not.toContain(9);
  });

  it('drops hits without a real title or outside the volume', async () => {
    mockFetchWithRetry.mockResolvedValue(
      searchResponse([
        hit(2, null), // missing title
        hit(3, ['   ']), // blank title
        hit(4, [{ en: 'not a string' }]),
        hit(99), // docid not in the volume
        hit(5, '  Plain string title '),
        hit(6, ['', 'Second entry']),
      ])
    );

    const result = await fetchRecommendedArticles(volumeWith([1, 2, 3, 4, 5, 6]), 1, 'jtest');

    expect(result.sort(byId)).toEqual([
      { id: 5, title: 'Plain string title' },
      { id: 6, title: 'Second entry' },
    ]);
  });

  it('returns [] when the search request fails or the payload is malformed', async () => {
    mockFetchWithRetry.mockRejectedValueOnce(new Error('HTTP 500'));
    expect(await fetchRecommendedArticles(volumeWith([1, 2]), 1, 'jtest')).toEqual([]);

    mockFetchWithRetry.mockResolvedValueOnce({ json: async () => ({ error: 'x' }) });
    expect(await fetchRecommendedArticles(volumeWith([1, 2]), 1, 'jtest')).toEqual([]);
  });
});
