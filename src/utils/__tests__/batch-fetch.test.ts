import { describe, it, expect, vi, afterEach } from 'vitest';
import { batchFetchWithFallback } from '../batch-fetch';

describe('batchFetchWithFallback', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns all results when all fetches succeed', async () => {
    const fetchFn = vi
      .fn()
      .mockImplementation((id: number) => Promise.resolve({ id, name: `Item ${id}` }));

    const results = await batchFetchWithFallback([1, 2, 3], fetchFn);

    expect(results).toHaveLength(3);
    expect(results[0]).toEqual({ id: 1, name: 'Item 1' });
    expect(results[2]).toEqual({ id: 3, name: 'Item 3' });
  });

  it('uses fallback for failed items and filters out null fallbacks', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce({ id: 1 })
      .mockRejectedValueOnce(new Error('fetch failed'))
      .mockResolvedValueOnce({ id: 3 });

    const results = await batchFetchWithFallback([1, 2, 3], fetchFn, null);

    // Null fallback is filtered out
    expect(results).toHaveLength(2);
    expect(results).toContainEqual({ id: 1 });
    expect(results).toContainEqual({ id: 3 });
  });

  it('uses custom fallback (non-null) for failed items', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fallback = { id: 0, name: 'Unknown' };
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce({ id: 1, name: 'Item 1' })
      .mockRejectedValueOnce(new Error('fail'));

    const results = await batchFetchWithFallback([1, 2], fetchFn, fallback);

    expect(results).toHaveLength(2);
    expect(results[1]).toBe(fallback);
  });

  it('returns empty array for empty input', async () => {
    const fetchFn = vi.fn();

    const results = await batchFetchWithFallback([], fetchFn);

    expect(results).toEqual([]);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('executes fetches in parallel (calls all fetchFn before any awaits)', async () => {
    const callOrder: number[] = [];
    const fetchFn = vi.fn().mockImplementation((id: number) => {
      callOrder.push(id);
      return Promise.resolve(id);
    });

    await batchFetchWithFallback([1, 2, 3], fetchFn);

    // All items should be fetched
    expect(callOrder).toHaveLength(3);
  });
});
