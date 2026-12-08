const ALLOWED_PDF_DOMAINS = [
  'zenodo.org',
  'arxiv.org',
  'hal.archives-ouvertes.fr',
  'hal.science',
  'archive.softwareheritage.org',
  'baobab.wacren.net',
];

export function isAllowedPdfDomain(url: string): boolean {
  try {
    const urlObj = new URL(url);
    if (urlObj.protocol !== 'https:') return false;
    const hostname = urlObj.hostname;
    return ALLOWED_PDF_DOMAINS.some(
      domain => hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

export function generateArticleFilename(
  journalCode: string,
  articleId: string | number,
  title: string
): string {
  const sanitizedTitle = title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 50);
  const prefix = journalCode ? `${journalCode}_` : '';
  return `${prefix}article_${articleId}_${sanitizedTitle}.pdf`;
}
