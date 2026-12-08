import { SOFTWARE_HERITAGE_URL } from '@/config/external-urls';

/**
 * Core SWHID (`swh:1:<type>:<40 hex>`) optionally followed by qualifiers
 * (`;origin=…;visit=…;anchor=…;path=…;lines=…`).
 * See https://docs.softwareheritage.org/devel/swh-model/persistent-identifiers.html
 */
const SWHID_PATTERN = /^swh:1:(cnt|dir|rev|rel|snp):[0-9a-f]{40}(;[^\s;]+)*$/;

export type SoftwareHeritageObjectType = 'cnt' | 'dir' | 'rev' | 'rel' | 'snp';

/**
 * Object types rendered by the Software Heritage `/browse/embed/<SWHID>/` view. Any other type
 * is rejected by the archive ("Objects of type … are not supported", swh-web `views/iframe.py`).
 */
const EMBEDDABLE_TYPES: ReadonlySet<SoftwareHeritageObjectType> = new Set(['cnt', 'dir']);

export interface SoftwareHeritageLinks {
  /** The SWHID as published (trimmed), used for display. */
  readonly swhid: string;
  readonly objectType: SoftwareHeritageObjectType;
  /** Archive page of the object. */
  readonly browseUrl: string;
  /** SVG badge served by the archive. */
  readonly badgeUrl: string;
  /** Embeddable viewer URL, or `null` when the archive cannot embed this object type. */
  readonly embedUrl: string | null;
}

/** Returns the object type of a valid SWHID, or `null` when the value is not an SWHID. */
export function parseSwhid(value?: string | null): SoftwareHeritageObjectType | null {
  const match = SWHID_PATTERN.exec(value?.trim() ?? '');
  return match ? (match[1] as SoftwareHeritageObjectType) : null;
}

/**
 * Builds the archive URLs of an SWHID, or returns `null` when the value is not an SWHID.
 * The SWHID is URI-encoded: the separators it relies on (`:`, `;`, `=`, `/`) are kept, while
 * characters that are not valid in a URL path (spaces, quotes, non-ASCII…) are escaped.
 * Qualifier values are percent-encoded by the SWHID spec (`%20`, `%3B`…): those existing
 * escapes are preserved instead of being double-encoded (`%2520`).
 */
export function getSoftwareHeritageLinks(
  value?: string | null,
  baseUrl: string = SOFTWARE_HERITAGE_URL
): SoftwareHeritageLinks | null {
  const objectType = parseSwhid(value);
  if (!objectType) return null;

  const swhid = (value as string).trim();
  const encoded = encodeURI(swhid)
    .replaceAll(/%25([0-9A-Fa-f]{2})/g, '%$1')
    .replaceAll('?', '%3F')
    .replaceAll('#', '%23');
  const base = baseUrl.replace(/\/+$/, '');

  return {
    swhid,
    objectType,
    browseUrl: `${base}/${encoded}`,
    badgeUrl: `${base}/badge/${encoded}/`,
    embedUrl: EMBEDDABLE_TYPES.has(objectType) ? `${base}/browse/embed/${encoded}/` : null,
  };
}
