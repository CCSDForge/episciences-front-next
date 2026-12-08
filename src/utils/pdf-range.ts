/**
 * HTTP range support for the PDF proxies (article preview route and /api/pdf-proxy).
 *
 * Browser PDF viewers (Chrome's in particular) request byte ranges when the server
 * advertises `Accept-Ranges: bytes`, which lets them render the first page of a
 * linearized PDF before the whole file is downloaded. The proxies forward a single
 * byte range upstream and relay a partial response as is; an upstream that ignores
 * the range answers 200 with the full file, which stays valid HTTP.
 */

// One byte range only (`bytes=0-1023`, `bytes=1024-`, `bytes=-500`): multipart ranges
// would need a multipart/byteranges body, so they are dropped and the full file is served.
const SINGLE_BYTE_RANGE = /^bytes=(?:\d+-\d*|-\d+)$/;

/** The client's `Range` header when it can be forwarded upstream, otherwise null. */
export function getForwardableRange(requestHeaders: Headers): string | null {
  const range = requestHeaders.get('Range')?.trim();
  return range && SINGLE_BYTE_RANGE.test(range) ? range : null;
}

/**
 * Copies the upstream range headers onto the proxied response headers and returns the
 * status to answer with: 206 for a partial upstream response, 200 for a full one.
 *
 * Returns null for a 206 without `Content-Range`: the partial body cannot be described to
 * the client, and relaying it as a 200 would let the browser cache a truncated PDF as the
 * complete file. The caller must not serve it.
 */
export function applyRangeResponseHeaders(upstream: Response, headers: Headers): 200 | 206 | null {
  if (upstream.headers.get('Accept-Ranges')?.toLowerCase() === 'bytes') {
    headers.set('Accept-Ranges', 'bytes');
  }

  if (upstream.status !== 206) return 200;

  const contentRange = upstream.headers.get('Content-Range');
  if (!contentRange) return null;

  headers.set('Content-Range', contentRange);
  // A 206 always means the upstream supports ranges, even if it omits Accept-Ranges.
  headers.set('Accept-Ranges', 'bytes');
  return 206;
}

/**
 * Headers for relaying an upstream `416 Range Not Satisfiable`: the given base headers plus
 * the upstream `Content-Range`, which tells the client the actual file size (RFC 9110,
 * section 15.5.17).
 */
export function getRangeNotSatisfiableHeaders(upstream: Response, base?: HeadersInit): Headers {
  const headers = new Headers(base);
  const contentRange = upstream.headers.get('Content-Range');
  if (contentRange) headers.set('Content-Range', contentRange);
  return headers;
}
