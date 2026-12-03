import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getJournalByCode } from '../journal';
import { getJournalCode } from '@/utils/static-build';

// Mock dependencies
vi.mock('@/config/api', () => ({
  API_URL: 'https://api.episciences.org',
}));

vi.mock('@/utils/env-loader', () => ({
  getJournalApiUrl: vi.fn((rvcode: string) => `https://api.${rvcode}.episciences.org`),
}));

// Mock global fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('journal service', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('getJournalCode', () => {
    it('should return the journal code from environment variable', () => {
      process.env.NEXT_PUBLIC_JOURNAL_RVCODE = 'testjournal';

      const result = getJournalCode();

      expect(result).toBe('testjournal');
    });

    it('should throw error if environment variable is not set', () => {
      delete process.env.NEXT_PUBLIC_JOURNAL_RVCODE;

      expect(() => getJournalCode()).toThrow(
        'NEXT_PUBLIC_JOURNAL_RVCODE environment variable is required'
      );
    });
  });

  describe('getJournalByCode', () => {
    it('should fetch journal by rvcode and transform response', async () => {
      const mockJournalData = {
        rvid: 456,
        code: 'customjournal',
        name: 'Custom Journal',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockJournalData),
      });

      const result = await getJournalByCode('customjournal');

      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/journals/customjournal'),
        expect.objectContaining({
          headers: { Accept: 'application/json' },
        })
      );
      expect(result.id).toBe(456);
      expect(result.code).toBe('customjournal');
    });

    it('should throw error if response is not ok', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      await expect(getJournalByCode('nonexistent')).rejects.toThrow(
        'Failed to fetch journal with code nonexistent'
      );
    });
  });
});
