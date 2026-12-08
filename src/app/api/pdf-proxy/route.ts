import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, sanitizeForLog } from '@/utils/validation';
import { isAllowedPdfDomain } from '@/utils/pdf';
import {
  applyRangeResponseHeaders,
  getForwardableRange,
  getRangeNotSatisfiableHeaders,
} from '@/utils/pdf-range';
import { logger } from '@/lib/logger';

// Rate limiting: 30 requests per minute per IP
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 30;
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute

// Cleanup expired entries every 5 minutes to prevent memory leak
setInterval(
  () => {
    const now = Date.now();
    for (const [key, record] of rateLimitMap.entries()) {
      if (now > record.resetTime) {
        rateLimitMap.delete(key);
      }
    }
  },
  5 * 60 * 1000
);

/**
 * Check if client has exceeded rate limit
 */
function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }

  if (record.count >= RATE_LIMIT) {
    return false;
  }

  record.count++;
  return true;
}

function isValidDisposition(disposition: string): boolean {
  return disposition === 'inline' || disposition === 'attachment';
}

// arxiv/zenodo may return an HTML error page with HTTP 200 (rate-limit, captcha, redirect).
// Streaming HTML with Content-Type: application/pdf causes Chrome to display
// "This content is blocked." in the iframe PDF viewer, so the upstream type must be checked.
function isPdfContentType(contentType: string): boolean {
  return contentType.includes('pdf') || contentType.includes('octet-stream');
}

function buildContentDisposition(disposition: string, filename: string | null): string {
  if (disposition === 'attachment' && filename) {
    const sanitizedFilename = filename.replace(/[^\w\s.-]/g, '_').slice(0, 200);
    return `attachment; filename="${sanitizedFilename}"`;
  }
  return disposition;
}

function buildPdfResponseHeaders(
  contentDisposition: string,
  allowedOrigin: string,
  contentLength: string | null
): Headers {
  const corsHeaders: Record<string, string> = {
    'Content-Type': 'application/pdf', // Always force application/pdf (upstream may send application/octet-stream)
    'Content-Disposition': contentDisposition, // 'inline' or 'attachment; filename="..."'
    'Cache-Control': 'public, max-age=604800, immutable', // 7 days cache
    'Access-Control-Allow-Methods': 'GET',
    'X-Robots-Tag': 'noindex',
  };
  if (allowedOrigin) {
    corsHeaders['Access-Control-Allow-Origin'] = allowedOrigin;
  }

  const headers = new Headers(corsHeaders);
  if (contentLength) {
    headers.set('Content-Length', contentLength);
  }

  return headers;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/**
 * GET /api/pdf-proxy - Proxy PDF requests to bypass CORS and control Content-Disposition
 * Query params:
 *   - url: PDF URL to proxy (required)
 *   - disposition: 'inline' (preview) or 'attachment' (download), defaults to 'inline'
 *   - filename: Optional filename for downloads (e.g., 'article_123.pdf')
 */
export async function GET(request: NextRequest) {
  // Get client IP
  const ip = getClientIp(request.headers);

  // Check rate limit
  if (!checkRateLimit(ip)) {
    logger.warn(`[PDF Proxy] Rate limit exceeded for IP: ${ip}`);
    return new NextResponse('Too many requests', { status: 429 });
  }

  // Get PDF URL, disposition, and filename from query params
  const searchParams = request.nextUrl.searchParams;
  const pdfUrl = searchParams.get('url');
  const disposition = searchParams.get('disposition') || 'inline';
  const filename = searchParams.get('filename');

  if (!pdfUrl) {
    return new NextResponse('Missing URL parameter', { status: 400 });
  }

  // Validate disposition parameter
  if (!isValidDisposition(disposition)) {
    return new NextResponse('Invalid disposition parameter (must be inline or attachment)', {
      status: 400,
    });
  }

  // Validate domain
  if (!isAllowedPdfDomain(pdfUrl)) {
    logger.warn(`[PDF Proxy] Blocked non-whitelisted domain: ${sanitizeForLog(pdfUrl)}`);
    return new NextResponse('Domain not allowed', { status: 403 });
  }

  try {
    // Fetch PDF with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 seconds

    // Forward a byte range so the browser PDF viewer can render the first page early.
    const range = getForwardableRange(request.headers);
    const response = await fetch(pdfUrl, {
      // lgtm[js/ssrf] — domain validated by isAllowedPdfDomain()
      signal: controller.signal,
      headers: {
        'User-Agent': 'Episciences-PDF-Proxy/1.0',
        ...(range && { Range: range }),
      },
    });

    clearTimeout(timeoutId);

    // The client asked for a range past the end of the file: an expected client-side miss,
    // relayed with the upstream Content-Range so the client learns the actual size.
    if (response.status === 416) {
      logger.warn(`[PDF Proxy] Range not satisfiable: ${sanitizeForLog(range ?? '')}`);
      return new NextResponse(null, {
        status: 416,
        headers: getRangeNotSatisfiableHeaders(response),
      });
    }

    if (!response.ok) {
      logger.error(
        `[PDF Proxy] Failed to fetch PDF: ${sanitizeForLog(response.statusText)} (${sanitizeForLog(pdfUrl)})`
      );
      return new NextResponse(`Failed to fetch PDF: ${response.statusText}`, {
        status: response.status,
      });
    }

    // Validate Content-Type from upstream (see isPdfContentType for why)
    const upstreamContentType = response.headers.get('Content-Type') ?? '';
    if (!isPdfContentType(upstreamContentType)) {
      logger.warn(
        `[PDF Proxy] Upstream returned unexpected Content-Type "${upstreamContentType}" for: ${sanitizeForLog(pdfUrl)}`
      );
      return new NextResponse('Upstream did not return a PDF', { status: 502 });
    }

    // Stream response with controlled Content-Disposition
    const contentDisposition = buildContentDisposition(disposition, filename);
    const allowedOrigin = process.env.NEXT_PUBLIC_EPISCIENCES_ALLOWED_ORIGIN || '';
    const contentLength = response.headers.get('Content-Length');
    const headers = buildPdfResponseHeaders(contentDisposition, allowedOrigin, contentLength);
    const status = applyRangeResponseHeaders(response, headers);
    if (status === null) {
      logger.error(
        `[PDF Proxy] Upstream returned 206 without Content-Range for: ${sanitizeForLog(pdfUrl)}`
      );
      return new NextResponse('Invalid upstream partial response', { status: 502 });
    }

    logger.debug(
      `[PDF Proxy] Successfully proxied PDF from: ${sanitizeForLog(new URL(pdfUrl).hostname)}`
    );

    // Stream the PDF without buffering in memory
    return new NextResponse(response.body, { status, headers });
  } catch (error) {
    if (isAbortError(error)) {
      logger.error(`[PDF Proxy] Request timeout for: ${sanitizeForLog(pdfUrl)}`);
      return new NextResponse('Request timeout', { status: 504 });
    }

    logger.error('[PDF Proxy] Error:', error);
    return new NextResponse('Internal server error', { status: 500 });
  }
}

/**
 * OPTIONS /api/pdf-proxy - Handle CORS preflight requests
 */
export async function OPTIONS() {
  const allowedOrigin = process.env.NEXT_PUBLIC_EPISCIENCES_ALLOWED_ORIGIN || '';
  const optionsHeaders: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
  if (allowedOrigin) {
    optionsHeaders['Access-Control-Allow-Origin'] = allowedOrigin;
  }
  return new NextResponse(null, { status: 200, headers: optionsHeaders });
}
