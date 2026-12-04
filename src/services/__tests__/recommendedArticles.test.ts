import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  pickRandomPaperIds,
  fetchRecommendedArticles,
  MAX_RECOMMENDED_ARTICLES,
} from '../recommendedArticles';
import { IVolume } from '@/types/volume';

const mockFetchArticle = vi.fn();
vi.mock('@/services/article', () => ({
  fetchArticle: (...args: unknown[]) => mockFetchArticle(...args),
}));

const volumeWith = (ids: number[]): IVolume =>
  ({
    id: 1,
    num: '1',
    downloadLink: '',
    articles: ids.map(paperid => ({ '@id': `/papers/${paperid}`, '@type': 'Paper', paperid })),
  }) as IVolume;

describe('pickRandomPaperIds', () => {
  it('returns an empty array when there is no volume', () => {
    expect(pickRandomPaperIds(null, 1)).toEqual([]);
    expect(pickRandomPaperIds(undefined, 1)).toEqual([]);
  });

  it('returns an empty array when the current article is the only one', () => {
    expect(pickRandomPaperIds(volumeWith([1]), 1)).toEqual([]);
  });

  it('excludes the current article (number or string id)', () => {
    expect(pickRandomPaperIds(volumeWith([1, 2, 3]), '2').sort()).toEqual([1, 3]);
    expect(pickRandomPaperIds(volumeWith([1, 2, 3]), 2).sort()).toEqual([1, 3]);
  });

  it('caps the result at MAX_RECOMMENDED_ARTICLES without duplicates', () => {
    const ids = pickRandomPaperIds(volumeWith([1, 2, 3, 4, 5, 6, 7, 8, 9, 1, 2]), 9);
    expect(ids).toHaveLength(MAX_RECOMMENDED_ARTICLES);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(9);
  });

  it('ignores entries without paperid', () => {
    const volume = volumeWith([1, 2]);
    volume.articles.push({ '@id': 'x', '@type': 'Paper' } as never);
    expect(pickRandomPaperIds(volume, 99).sort()).toEqual([1, 2]);
  });

  it('uses the injected random source', () => {
    // random() = 0 keeps the original order
    expect(pickRandomPaperIds(volumeWith([1, 2, 3, 4]), 99, 2, () => 0)).toEqual([1, 2]);
    // random() close to 1 swaps with the last remaining candidate
    expect(pickRandomPaperIds(volumeWith([1, 2, 3, 4]), 99, 2, () => 0.999)).toEqual([4, 1]);
  });
});

describe('fetchRecommendedArticles', () => {
  beforeEach(() => {
    mockFetchArticle.mockReset();
  });

  it('returns [] without fetching when there is nothing to recommend', async () => {
    expect(await fetchRecommendedArticles(volumeWith([1]), 1, 'jtest')).toEqual([]);
    expect(mockFetchArticle).not.toHaveBeenCalled();
  });

  it('fetches picked articles with the journal code and keeps id + title', async () => {
    mockFetchArticle.mockImplementation(async (id: string) => ({
      id: Number(id),
      title: `Title ${id}`,
      abstract: 'ignored',
    }));

    const result = await fetchRecommendedArticles(volumeWith([1, 2, 3]), 1, 'jtest');

    expect(mockFetchArticle).toHaveBeenCalledTimes(2);
    expect(mockFetchArticle).toHaveBeenCalledWith(expect.any(String), 'jtest');
    expect(result.sort((a, b) => a.id - b.id)).toEqual([
      { id: 2, title: 'Title 2' },
      { id: 3, title: 'Title 3' },
    ]);
  });

  it('drops articles that failed, are missing or have no title', async () => {
    mockFetchArticle.mockImplementation(async (id: string) => {
      if (id === '2') return null;
      if (id === '3') throw new Error('boom');
      if (id === '4') return { id: 4, title: '' };
      return { id: Number(id), title: `Title ${id}` };
    });

    const result = await fetchRecommendedArticles(volumeWith([1, 2, 3, 4, 5]), 1, 'jtest');
    expect(result).toEqual([{ id: 5, title: 'Title 5' }]);
  });
});
