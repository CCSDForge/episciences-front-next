import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/services/article', () => ({
  fetchArticle: vi.fn(),
}));

vi.mock('@/utils/pdf', () => ({
  isAllowedPdfDomain: vi.fn(() => true),
}));

vi.mock('@/utils/validation', () => ({
  isValidJournalId: vi.fn(() => true),
  sanitizeForLog: vi.fn((v: string) => v),
}));

import { fetchArticle } from '@/services/article';

function makeRequest(journalId: string, id: string): NextRequest {
  return new NextRequest(`http://localhost/sites/${journalId}/fr/articles/${id}/preview`);
}

function makeContext(journalId: string, id: string) {
  return { params: Promise.resolve({ journalId, lang: 'fr' as const, id }) };
}

describe('GET /articles/[id]/preview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it('returns 404 when the article belongs to a different journal', async () => {
    vi.mocked(fetchArticle).mockResolvedValue({
      id: 18632,
      journalCode: 'fajpc',
      pdfLink: 'https://hal.science/hal-05671009v1/document',
      title: 'Some article',
      authors: [],
    } as never);

    const { GET } = await import('../route');
    const res = await GET(makeRequest('slovo', '18632'), makeContext('slovo', '18632'));

    expect(res.status).toBe(404);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('serves the PDF preview when the article belongs to the requested journal', async () => {
    vi.mocked(fetchArticle).mockResolvedValue({
      id: 18632,
      journalCode: 'fajpc',
      pdfLink: 'https://hal.science/hal-05671009v1/document',
      title: 'Some article',
      authors: [],
    } as never);
    vi.mocked(global.fetch).mockResolvedValueOnce(new Response('%PDF-1.4', { status: 200 }));

    const { GET } = await import('../route');
    const res = await GET(makeRequest('fajpc', '18632'), makeContext('fajpc', '18632'));

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
  });

  it('serves the PDF preview when journalCode is absent from the payload', async () => {
    vi.mocked(fetchArticle).mockResolvedValue({
      id: 18632,
      pdfLink: 'https://hal.science/hal-05671009v1/document',
      title: 'Some article',
      authors: [],
    } as never);
    vi.mocked(global.fetch).mockResolvedValueOnce(new Response('%PDF-1.4', { status: 200 }));

    const { GET } = await import('../route');
    const res = await GET(makeRequest('fajpc', '18632'), makeContext('fajpc', '18632'));

    expect(res.status).toBe(200);
  });

  it('forwards the browser byte range upstream and answers 206', async () => {
    vi.mocked(fetchArticle).mockResolvedValue({
      id: 18632,
      journalCode: 'fajpc',
      pdfLink: 'https://hal.science/hal-05671009v1/document',
      title: 'Some article',
      authors: [],
    } as never);
    vi.mocked(global.fetch).mockResolvedValueOnce(
      new Response('%P', {
        status: 206,
        headers: { 'Content-Range': 'bytes 0-1/1000', 'Accept-Ranges': 'bytes' },
      })
    );

    const { GET } = await import('../route');
    const request = new NextRequest('http://localhost/sites/fajpc/fr/articles/18632/preview', {
      headers: { Range: 'bytes=0-1' },
    });
    const res = await GET(request, makeContext('fajpc', '18632'));

    const init = vi.mocked(global.fetch).mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).Range).toBe('bytes=0-1');
    expect(res.status).toBe(206);
    expect(res.headers.get('Content-Range')).toBe('bytes 0-1/1000');
    expect(res.headers.get('Accept-Ranges')).toBe('bytes');
  });

  describe('invalid or unsatisfiable ranges', () => {
    const article = {
      id: 18632,
      journalCode: 'fajpc',
      pdfLink: 'https://hal.science/hal-05671009v1/document',
      title: 'Some article',
      authors: [],
    };
    const makeRangeRequest = (range: string) =>
      new NextRequest('http://localhost/sites/fajpc/fr/articles/18632/preview', {
        headers: { Range: range },
      });

    it('answers 502 when the upstream sends a 206 without Content-Range', async () => {
      vi.mocked(fetchArticle).mockResolvedValue(article as never);
      vi.mocked(global.fetch).mockResolvedValueOnce(new Response('%P', { status: 206 }));

      const { GET } = await import('../route');
      const res = await GET(makeRangeRequest('bytes=0-1'), makeContext('fajpc', '18632'));

      expect(res.status).toBe(502);
      expect(res.headers.get('Cache-Control')).toContain('no-store');
    });

    it('relays a 416 with the upstream Content-Range', async () => {
      vi.mocked(fetchArticle).mockResolvedValue(article as never);
      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */1000' } })
      );

      const { GET } = await import('../route');
      const res = await GET(makeRangeRequest('bytes=5000-'), makeContext('fajpc', '18632'));

      expect(res.status).toBe(416);
      expect(res.headers.get('Content-Range')).toBe('bytes */1000');
      expect(res.headers.get('Cache-Control')).toContain('no-store');
    });
  });
});
