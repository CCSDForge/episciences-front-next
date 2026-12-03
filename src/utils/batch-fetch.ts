/**
 * Batch Fetch Utilities
 *
 * Utilities for fetching multiple items in parallel with error handling.
 * Ensures partial failures don't block the entire operation.
 */
import { logger } from '@/lib/logger';

/**
 * Fetch multiple items in parallel with automatic fallback handling
 *
 * This function executes fetch operations in parallel using Promise.allSettled,
 * which means individual failures won't cause the entire batch to fail.
 *
 * @template T - The type of items to fetch
 * @template R - The type of result returned by the fetch function
 *
 * @param items - Array of items to fetch (e.g., article IDs, volume IDs)
 * @param fetchFn - Async function that fetches a single item
 * @param fallback - Optional fallback value for failed fetches (null by default)
 * @param context - Optional context string for logging (defaults to "BatchFetch")
 *
 * @returns Array of successfully fetched results (failed fetches return fallback or are filtered out)
 *
 * @example
 * // Fetch multiple articles by ID
 * const articleIds = ['123', '456', '789'];
 * const articles = await batchFetchWithFallback(
 *   articleIds,
 *   (id) => fetchArticle(id),
 *   null,
 *   'Articles'
 * );
 *
 * @example
 * // Fetch with custom fallback
 * const volumes = await batchFetchWithFallback(
 *   volumeIds,
 *   (id) => fetchVolume(id),
 *   { id: 0, title: 'Unknown' }, // Custom fallback
 *   'Volumes'
 * );
 */
export async function batchFetchWithFallback<T, R>(
  items: T[],
  fetchFn: (item: T) => Promise<R>,
  fallback: R | null = null,
  context: string = 'BatchFetch'
): Promise<R[]> {
  // Execute all fetches in parallel
  const results = await Promise.allSettled(items.map(item => fetchFn(item)));

  // Process results: extract successful values, log failures
  return results
    .map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        logger.warn(`[${context}] Item ${index} failed:`, result.reason?.message || result.reason);
        return fallback;
      }
    })
    .filter((item): item is R => item !== null);
}
