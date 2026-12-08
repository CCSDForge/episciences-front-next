import { describe, it, expect } from 'vitest';
import { getSoftwareHeritageLinks, parseSwhid } from '../software-heritage';

const HASH = '0123456789abcdef0123456789abcdef01234567';
const BASE = 'https://archive.softwareheritage.org';

describe('parseSwhid', () => {
  it.each(['cnt', 'dir', 'rev', 'rel', 'snp'] as const)('accepts a core %s SWHID', type => {
    expect(parseSwhid(`swh:1:${type}:${HASH}`)).toBe(type);
  });

  it('accepts qualifiers and surrounding whitespace', () => {
    expect(
      parseSwhid(
        `  swh:1:cnt:${HASH};origin=https://github.com/foo/bar;visit=swh:1:snp:${HASH};path=/src/a.py;lines=1-9 `
      )
    ).toBe('cnt');
  });

  it.each([
    ['empty', ''],
    ['null', null],
    ['undefined', undefined],
    ['a word containing "swh"', 'Swhatever'],
    ['an URL mentioning swh', `https://example.org/swh:1:dir:${HASH}`],
    ['an unknown object type', `swh:1:ori:${HASH}`],
    ['an unsupported scheme version', `swh:2:dir:${HASH}`],
    ['a short hash', 'swh:1:dir:abcdef'],
    ['an uppercase hash', `swh:1:dir:${HASH.toUpperCase()}`],
    ['an empty qualifier', `swh:1:dir:${HASH};`],
  ])('rejects %s', (_label, value) => {
    expect(parseSwhid(value as string | null | undefined)).toBeNull();
  });
});

describe('getSoftwareHeritageLinks', () => {
  it('returns null for a non-SWHID value', () => {
    expect(getSoftwareHeritageLinks('swh-like-value')).toBeNull();
  });

  it('builds browse, badge and embed URLs for an embeddable directory', () => {
    const swhid = `swh:1:dir:${HASH}`;
    expect(getSoftwareHeritageLinks(swhid, BASE)).toEqual({
      swhid,
      objectType: 'dir',
      browseUrl: `${BASE}/${swhid}`,
      badgeUrl: `${BASE}/badge/${swhid}/`,
      embedUrl: `${BASE}/browse/embed/${swhid}/`,
    });
  });

  it('builds an embed URL for a content object', () => {
    expect(getSoftwareHeritageLinks(`swh:1:cnt:${HASH}`, BASE)?.embedUrl).toBe(
      `${BASE}/browse/embed/swh:1:cnt:${HASH}/`
    );
  });

  it.each(['rev', 'rel', 'snp'])('has no embed URL for a %s object', type => {
    const links = getSoftwareHeritageLinks(`swh:1:${type}:${HASH}`, BASE);
    expect(links?.embedUrl).toBeNull();
    expect(links?.badgeUrl).toBe(`${BASE}/badge/swh:1:${type}:${HASH}/`);
  });

  it('keeps qualifier separators and escapes characters invalid in a URL', () => {
    const swhid = `swh:1:cnt:${HASH};origin=https://github.com/foo/bär;path=/a?b#c.py`;
    const links = getSoftwareHeritageLinks(swhid, BASE);
    expect(links?.swhid).toBe(swhid);
    expect(links?.browseUrl).toBe(
      `${BASE}/swh:1:cnt:${HASH};origin=https://github.com/foo/b%C3%A4r;path=/a%3Fb%23c.py`
    );
  });

  it('preserves percent-encoded qualifier values instead of double-encoding them', () => {
    const swhid = `swh:1:cnt:${HASH};origin=https://github.com/foo/bar;path=/my%20file%3B1.py`;
    const links = getSoftwareHeritageLinks(swhid, BASE);
    expect(links?.browseUrl).toBe(`${BASE}/${swhid}`);
    expect(links?.badgeUrl).toBe(`${BASE}/badge/${swhid}/`);
    expect(links?.embedUrl).toBe(`${BASE}/browse/embed/${swhid}/`);
  });

  it('still escapes a lone percent sign that is not a valid escape', () => {
    const links = getSoftwareHeritageLinks(`swh:1:cnt:${HASH};path=/100%.py`, BASE);
    expect(links?.browseUrl).toBe(`${BASE}/swh:1:cnt:${HASH};path=/100%25.py`);
  });

  it('strips trailing slashes from the base URL and uses the configured default', () => {
    expect(getSoftwareHeritageLinks(`swh:1:dir:${HASH}`, `${BASE}//`)?.browseUrl).toBe(
      `${BASE}/swh:1:dir:${HASH}`
    );
    expect(getSoftwareHeritageLinks(`swh:1:dir:${HASH}`)?.browseUrl).toBe(
      `${BASE}/swh:1:dir:${HASH}`
    );
  });
});
