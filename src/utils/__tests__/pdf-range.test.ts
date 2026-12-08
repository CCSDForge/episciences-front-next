import { describe, it, expect } from 'vitest';
import { applyRangeResponseHeaders, getForwardableRange } from '../pdf-range';

describe('getForwardableRange', () => {
  it.each(['bytes=0-1023', 'bytes=1024-', 'bytes=-500', ' bytes=0-1 '])(
    'forwards the single byte range %j',
    range => {
      expect(getForwardableRange(new Headers({ Range: range }))).toBe(range.trim());
    }
  );

  it.each([
    ['no Range header', undefined],
    ['a multipart range', 'bytes=0-10, 20-30'],
    ['another unit', 'items=0-10'],
    ['a malformed range', 'bytes=abc'],
    ['an empty range', 'bytes=-'],
  ])('ignores %s', (_label, range) => {
    const headers = new Headers(range === undefined ? {} : { Range: range });
    expect(getForwardableRange(headers)).toBeNull();
  });
});

describe('applyRangeResponseHeaders', () => {
  it('relays a partial upstream response as 206 with its Content-Range', () => {
    const upstream = new Response('%PDF', {
      status: 206,
      headers: { 'Content-Range': 'bytes 0-3/1000', 'Accept-Ranges': 'bytes' },
    });
    const headers = new Headers();

    expect(applyRangeResponseHeaders(upstream, headers)).toBe(206);
    expect(headers.get('Content-Range')).toBe('bytes 0-3/1000');
    expect(headers.get('Accept-Ranges')).toBe('bytes');
  });

  it('advertises range support on a full response from an upstream that supports it', () => {
    const upstream = new Response('%PDF', { status: 200, headers: { 'Accept-Ranges': 'bytes' } });
    const headers = new Headers();

    expect(applyRangeResponseHeaders(upstream, headers)).toBe(200);
    expect(headers.get('Accept-Ranges')).toBe('bytes');
    expect(headers.has('Content-Range')).toBe(false);
  });

  it('does not advertise range support the upstream does not offer', () => {
    const upstream = new Response('%PDF', { status: 200, headers: { 'Accept-Ranges': 'none' } });
    const headers = new Headers();

    expect(applyRangeResponseHeaders(upstream, headers)).toBe(200);
    expect(headers.has('Accept-Ranges')).toBe(false);
  });

  it('answers 206 with Accept-Ranges even when the upstream omits it', () => {
    const upstream = new Response('%PDF', {
      status: 206,
      headers: { 'Content-Range': 'bytes 0-3/1000' },
    });
    const headers = new Headers();

    expect(applyRangeResponseHeaders(upstream, headers)).toBe(206);
    expect(headers.get('Accept-Ranges')).toBe('bytes');
  });
});
