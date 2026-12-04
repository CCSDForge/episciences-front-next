'use client';

import { PDFProxyIframe } from '@/components/PDFProxyIframe/PDFProxyIframe';

interface PreviewSectionProps {
  readonly previewHref: string;
  /** Server-translated accessible name of the iframe. */
  readonly title: string;
}

export default function PreviewSection({
  previewHref,
  title,
}: PreviewSectionProps): React.JSX.Element | null {
  if (!previewHref) return null;

  return (
    <PDFProxyIframe
      src={previewHref}
      height="600px"
      title={title}
      className="articleDetails-content-article-section-content-preview"
    />
  );
}
