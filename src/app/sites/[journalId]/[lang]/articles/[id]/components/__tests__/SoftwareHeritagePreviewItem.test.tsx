import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import SoftwareHeritagePreviewItem, {
  SoftwareHeritagePreviewItemLabels,
} from '../SoftwareHeritagePreviewItem';
import { getSoftwareHeritageLinks, SoftwareHeritageLinks } from '@/utils/software-heritage';

// Components under test render <Link>, which calls useTranslation(); provide a
// stub so react-i18next doesn't warn about a missing i18next instance.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

// happy-dom refuses to load iframe pages; the real viewer (sandbox, referrer policy, retry) is
// covered by its own tests, here we only check what is mounted and with which props.
vi.mock('@/components/ExternalEmbedViewer/ExternalEmbedViewer', () => ({
  ExternalEmbedViewer: ({ src, title }: { src: string; title: string }) => (
    <div data-testid="external-embed-viewer" data-src={src} title={title} />
  ),
}));

const HASH = '0123456789abcdef0123456789abcdef01234567';
const BASE = 'https://archive.softwareheritage.org';

const labels: SoftwareHeritagePreviewItemLabels = {
  badge: `Software Heritage archive: swh:1:dir:${HASH}`,
  preview: 'Preview',
  hidePreview: 'Hide preview',
  externalContentNotice: 'Previews load external content from archive.softwareheritage.org',
  openOnArchive: 'Open on Software Heritage',
  newWindow: '(new window)',
  viewerTitle: 'Software Heritage viewer',
  loading: 'Loading…',
  error: 'Failed to load',
  retry: 'Retry',
};

function links(type: string): SoftwareHeritageLinks {
  return getSoftwareHeritageLinks(`swh:1:${type}:${HASH}`, BASE) as SoftwareHeritageLinks;
}

describe('SoftwareHeritagePreviewItem', () => {
  it('renders a sized badge link with an explicit accessible name and new-window notice', () => {
    render(<SoftwareHeritagePreviewItem links={links('dir')} labels={labels} />);

    const badgeLink = screen.getByRole('link', {
      name: `Software Heritage archive: swh:1:dir:${HASH} (new window)`,
    });
    expect(badgeLink).toHaveAttribute('href', `${BASE}/swh:1:dir:${HASH}`);
    expect(badgeLink).toHaveAttribute('target', '_blank');

    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', `${BASE}/badge/swh:1:dir:${HASH}/`);
    expect(img).toHaveAttribute('width', '407');
    expect(img).toHaveAttribute('height', '20');
  });

  it('renders a visible "Open on Software Heritage" link', () => {
    render(<SoftwareHeritagePreviewItem links={links('dir')} labels={labels} />);

    expect(
      screen.getByRole('link', { name: 'Open on Software Heritage (new window)' })
    ).toHaveAttribute('href', `${BASE}/swh:1:dir:${HASH}`);
  });

  it('does not load the third-party embed until the user asks for it', () => {
    const { container } = render(
      <SoftwareHeritagePreviewItem links={links('dir')} labels={labels} />
    );

    const toggle = screen.getByRole('button', { name: 'Preview' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).not.toHaveAttribute('aria-controls');
    expect(toggle).toHaveAccessibleDescription(labels.externalContentNotice);
    expect(container.querySelector('iframe')).toBeNull();
    expect(screen.queryByTestId('external-embed-viewer')).not.toBeInTheDocument();
  });

  it('mounts the embed viewer on click and removes it when hidden again', async () => {
    render(<SoftwareHeritagePreviewItem links={links('dir')} labels={labels} />);

    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));

    const toggle = screen.getByRole('button', { name: 'Hide preview' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(toggle.getAttribute('aria-controls')!)).toBeInTheDocument();

    const viewer = await screen.findByTestId('external-embed-viewer');
    expect(viewer).toHaveAttribute('data-src', `${BASE}/browse/embed/swh:1:dir:${HASH}/`);
    expect(viewer).toHaveAttribute('title', 'Software Heritage viewer');

    fireEvent.click(toggle);
    expect(screen.queryByTestId('external-embed-viewer')).not.toBeInTheDocument();
  });

  it.each(['rev', 'rel', 'snp'])(
    'offers no preview for a %s object, only the badge and link',
    type => {
      render(<SoftwareHeritagePreviewItem links={links(type)} labels={labels} />);

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.queryByText(labels.externalContentNotice)).not.toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Open on Software Heritage (new window)' })
      ).toBeInTheDocument();
    }
  );

  it('renders the relationship badge and children (citation)', () => {
    render(
      <SoftwareHeritagePreviewItem
        links={links('dir')}
        labels={labels}
        relationshipBadge={<div>Is supplemented by</div>}
      >
        <p>Some citation</p>
      </SoftwareHeritagePreviewItem>
    );

    expect(screen.getByText('Is supplemented by')).toBeInTheDocument();
    expect(screen.getByText('Some citation')).toBeInTheDocument();
  });
});
