'use client';

import { useId, useState } from 'react';
import dynamic from 'next/dynamic';
import { Link } from '@/components/Link/Link';
import { EyeIcon, EyeSlashIcon, ExternalLinkIcon } from '@/components/icons';
import NewWindowNotice from '@/components/NewWindowNotice/NewWindowNotice';
import type { SoftwareHeritageLinks } from '@/utils/software-heritage';

const ExternalEmbedViewer = dynamic(
  () =>
    import('@/components/ExternalEmbedViewer/ExternalEmbedViewer').then(m => m.ExternalEmbedViewer),
  { loading: () => null }
);

// Intrinsic size of the archive badge ("archived | swh:1:<type>:<hash>"): the core SWHID it
// displays has a fixed length, so the size is the same for every object type. Declaring it
// reserves the box before the third-party SVG loads (no layout shift).
const BADGE_WIDTH = 407;
const BADGE_HEIGHT = 20;

export interface SoftwareHeritagePreviewItemLabels {
  readonly badge: string;
  readonly preview: string;
  readonly hidePreview: string;
  readonly externalContentNotice: string;
  readonly openOnArchive: string;
  readonly newWindow: string;
  readonly viewerTitle: string;
  readonly loading: string;
  readonly error: string;
  readonly retry: string;
}

interface SoftwareHeritagePreviewItemProps {
  readonly links: SoftwareHeritageLinks;
  readonly relationshipBadge?: React.ReactNode;
  readonly labels: SoftwareHeritagePreviewItemLabels;
  readonly children?: React.ReactNode;
}

/**
 * Software Heritage archived object: badge + outbound link, and, for object types the archive can
 * embed, a closed-by-default preview. The third-party iframe (which sets anti-bot cookies and
 * downloads ~320 KB) is only mounted after an explicit user click.
 */
export default function SoftwareHeritagePreviewItem({
  links,
  relationshipBadge,
  labels,
  children,
}: SoftwareHeritagePreviewItemProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const viewerId = useId();
  const noticeId = useId();

  return (
    <div className="articleDetails-content-article-section-content-linkedPublications-publication">
      {relationshipBadge}
      <div className="articleDetails-content-article-section-content-linkedPublications-swh-row">
        <Link
          href={links.browseUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="articleDetails-content-article-section-content-linkedPublications-swh-badge"
        >
          <img
            className="articleDetails-content-article-section-content-linkedPublications-publication-img"
            src={links.badgeUrl}
            alt={labels.badge}
            width={BADGE_WIDTH}
            height={BADGE_HEIGHT}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
          />
          <NewWindowNotice label={labels.newWindow} />
        </Link>
        <div className="articleDetails-content-article-section-content-linkedPublications-swh-actions">
          {links.embedUrl && (
            <button
              type="button"
              className="articleDetails-content-article-section-content-linkedPublications-swh-action"
              aria-expanded={isOpen}
              // The viewer is only in the DOM while open: no dangling IDREF when collapsed.
              aria-controls={isOpen ? viewerId : undefined}
              aria-describedby={noticeId}
              onClick={() => setIsOpen(open => !open)}
            >
              {isOpen ? <EyeSlashIcon size={16} /> : <EyeIcon size={16} />}
              <span>{isOpen ? labels.hidePreview : labels.preview}</span>
            </button>
          )}
          <Link
            href={links.browseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="articleDetails-content-article-section-content-linkedPublications-swh-action"
          >
            <ExternalLinkIcon size={14} />
            <span>{labels.openOnArchive}</span>
            <NewWindowNotice label={labels.newWindow} />
          </Link>
        </div>
      </div>

      {links.embedUrl && (
        <p
          id={noticeId}
          className="articleDetails-content-article-section-content-linkedPublications-swh-notice"
        >
          {labels.externalContentNotice}
        </p>
      )}

      {children && (
        <div className="articleDetails-content-article-section-content-linkedPublications-repository-citation">
          {children}
        </div>
      )}

      {isOpen && links.embedUrl && (
        <div
          id={viewerId}
          className="articleDetails-content-article-section-content-linkedPublications-repository-viewer"
        >
          <ExternalEmbedViewer
            src={links.embedUrl}
            title={labels.viewerTitle}
            loadingLabel={labels.loading}
            errorLabel={labels.error}
            retryLabel={labels.retry}
            className="articleDetails-content-article-section-content-linkedPublications-publication-embed"
          />
        </div>
      )}
    </div>
  );
}
