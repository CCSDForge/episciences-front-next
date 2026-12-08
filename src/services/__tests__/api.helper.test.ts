import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiCall } from '../api.helper';

describe('api.helper', () => {
  const mockFetch = vi.fn();
  const originalFetch = global.fetch;
  const apiRoot = 'https://api.example.com';

  beforeEach(() => {
    global.fetch = mockFetch;
    vi.stubEnv('NEXT_PUBLIC_API_ROOT_ENDPOINT', apiRoot);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.unstubAllEnvs();
    vi.resetAllMocks();
  });

  describe('apiCall', () => {
    it('should make a successful GET request', async () => {
      const mockResponse = { id: 1, name: 'Test' };
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await apiCall('test-endpoint');

      expect(mockFetch).toHaveBeenCalledWith(
        `${apiRoot}/test-endpoint`,
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
      expect(result).toEqual(mockResponse);
    });

    it('should throw an error when API root is missing', async () => {
      vi.stubEnv('NEXT_PUBLIC_API_ROOT_ENDPOINT', '');
      await expect(apiCall('test')).rejects.toThrow('API root endpoint not defined');
    });

    it('should handle API errors', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      });

      await expect(apiCall('test')).rejects.toThrow('API error: 404 Not Found');
    });

    it('should pass options correctly', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      });

      await apiCall('test', {
        method: 'POST',
        body: { foo: 'bar' },
        headers: { 'X-Custom': 'value' },
      });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ foo: 'bar' }),
          headers: expect.objectContaining({
            'X-Custom': 'value',
          }),
        })
      );
    });
  });
});
