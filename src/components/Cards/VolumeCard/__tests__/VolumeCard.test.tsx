import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { checkA11y } from '@/test-utils/axe-helper';
import VolumeTileCard from '../VolumeTileCard';
import VolumeListCard from '../VolumeListCard';
import { VOLUME_TYPE } from '@/utils/volume';
import { IVolume } from '@/types/volume';

// Mock Link
vi.mock('@/components/Link/Link', () => ({
  Link: ({
    href,
    children,
    className,
    prefetch: _prefetch,
    lang: _lang,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
    prefetch?: boolean;
    lang?: string;
    [key: string]: unknown;
  }) => (
    <a href={href} className={className} {...rest}>
      {children}
    </a>
  ),
}));

// Mock next/image
vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

// Mock icons
vi.mock('@/components/icons', () => ({
  FileGreyIcon: () => <span data-testid="file-icon" />,
  DownloadBlackIcon: () => <span data-testid="download-icon" />,
  CaretUpBlackIcon: () => <span data-testid="caret-up-icon" />,
  CaretDownBlackIcon: () => <span data-testid="caret-down-icon" />,
  OrcidIcon: ({ ariaLabel }: { ariaLabel?: string }) => <img alt={ariaLabel} />,
}));

// Mock MathJax
vi.mock('@/components/MathJax/MathJax', () => ({
  default: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

const mockT = vi.fn((key: string) => {
  const translations: Record<string, string> = {
    'common.volumeCard.volume': 'Volume',
    'common.volumeCard.specialIssue': 'Special Issue',
    'common.volumeCard.proceeding': 'Proceedings',
    'common.articles': 'articles',
    'common.article': 'article',
    'common.about': 'About',
    'common.pdf': 'PDF',
    'pages.articleDetails.download.openPDF': 'Open PDF',
    'components.header.newWindow': '(new window)',
  };
  return translations[key] || key;
});

const baseVolume: IVolume = {
  id: 42,
  num: '7',
  title: { en: 'English Volume Title', fr: 'Titre du volume en français' },
  year: 2024,
  articles: [{ id: 1 } as any, { id: 2 } as any],
  downloadLink: '/volumes/42/download',
};

describe('VolumeListCard', () => {
  it('renders the volume number', () => {
    render(<VolumeListCard language="en" t={mockT as any} volume={baseVolume} />);
    expect(screen.getAllByText(/Volume 7/).length).toBeGreaterThan(0);
  });

  it.each([
    {
      description: 'renders the volume title in the requested language',
      language: 'en' as const,
      label: 'English Volume Title',
    },
    {
      description: 'renders the volume title in French',
      language: 'fr' as const,
      label: 'Titre du volume en français',
    },
    { description: 'renders the article count', language: 'en' as const, label: /2 articles/ },
  ])('$description', ({ language, label }) => {
    render(<VolumeListCard language={language} t={mockT as any} volume={baseVolume} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('renders singular article for single article', () => {
    const singleArticleVolume: IVolume = { ...baseVolume, articles: [{ id: 1 } as any] };
    render(<VolumeListCard language="en" t={mockT as any} volume={singleArticleVolume} />);
    expect(screen.getByText(/1 article/)).toBeInTheDocument();
  });

  it('renders the year', () => {
    render(<VolumeListCard language="en" t={mockT as any} volume={baseVolume} />);
    expect(screen.getByText('2024')).toBeInTheDocument();
  });

  it('renders download link when available', () => {
    render(<VolumeListCard language="en" t={mockT as any} volume={baseVolume} />);
    expect(screen.getByText('PDF')).toBeInTheDocument();
  });

  it('does not render download link when not available', () => {
    const noDownload: IVolume = { ...baseVolume, downloadLink: '' };
    render(<VolumeListCard language="en" t={mockT as any} volume={noDownload} />);
    expect(screen.queryByText('PDF')).not.toBeInTheDocument();
  });

  it('shows "Special Issue" label for special issue type', () => {
    const specialIssue: IVolume = { ...baseVolume, types: [VOLUME_TYPE.SPECIAL_ISSUE] };
    render(<VolumeListCard language="en" t={mockT as any} volume={specialIssue} />);
    expect(screen.getAllByText(/Special Issue/).length).toBeGreaterThan(0);
  });

  it('shows "Proceedings" label for proceedings type', () => {
    const proceedings: IVolume = { ...baseVolume, types: [VOLUME_TYPE.PROCEEDINGS] };
    render(<VolumeListCard language="en" t={mockT as any} volume={proceedings} />);
    expect(screen.getAllByText(/Proceedings/).length).toBeGreaterThan(0);
  });

  it('toggles description open/closed on click', async () => {
    const user = userEvent.setup();
    const volumeWithDesc: IVolume = {
      ...baseVolume,
      description: { en: 'A detailed description', fr: 'Une description détaillée' },
    };
    const { container } = render(
      <VolumeListCard language="en" t={mockT as any} volume={volumeWithDesc} />
    );

    expect(
      container.querySelector('.volumeCard-content-description-title-closed')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /About/ }));
    expect(
      container.querySelector('.volumeCard-content-description-title-closed')
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /About/ }));
    expect(
      container.querySelector('.volumeCard-content-description-title-closed')
    ).toBeInTheDocument();
  });

  it('description toggle has aria-expanded="false" when collapsed', () => {
    const volumeWithDesc: IVolume = {
      ...baseVolume,
      description: { en: 'Description text', fr: 'Description' },
    };
    render(<VolumeListCard language="en" t={mockT as any} volume={volumeWithDesc} />);
    expect(screen.getByRole('button', { name: /About/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('description toggle has aria-expanded="true" after opening', async () => {
    const user = userEvent.setup();
    const volumeWithDesc: IVolume = {
      ...baseVolume,
      description: { en: 'Description text', fr: 'Description' },
    };
    render(<VolumeListCard language="en" t={mockT as any} volume={volumeWithDesc} />);
    await user.click(screen.getByRole('button', { name: /About/ }));
    expect(screen.getByRole('button', { name: /About/ })).toHaveAttribute('aria-expanded', 'true');
  });

  it('description toggle is keyboard accessible', async () => {
    const user = userEvent.setup();
    const volumeWithDesc: IVolume = {
      ...baseVolume,
      description: { en: 'Description text', fr: 'Description' },
    };
    const { container } = render(
      <VolumeListCard language="en" t={mockT as any} volume={volumeWithDesc} />
    );
    const toggle = screen.getByRole('button', { name: /About/ });
    toggle.focus();
    await user.keyboard('{Enter}');
    expect(
      container.querySelector('.volumeCard-content-description-title-closed')
    ).not.toBeInTheDocument();
  });

  it('renders committee members when present', () => {
    const volumeWithCommittee: IVolume = {
      ...baseVolume,
      committee: [
        { uuid: '1', screenName: 'Alice Martin', orcid: '0000-0002-2933-2522' },
        { uuid: '2', screenName: 'Bob Smith' },
      ],
    };
    const { container } = render(
      <VolumeListCard language="en" t={mockT as any} volume={volumeWithCommittee} />
    );
    expect(container.querySelector('.volumeCard-content-committee')).toHaveTextContent(
      'Alice Martin, Bob Smith'
    );
    const orcidLinks = container.querySelectorAll('.volumeCard-content-committee a');
    expect(orcidLinks).toHaveLength(1);
    expect(orcidLinks[0]).toHaveAttribute('href', 'https://orcid.org/0000-0002-2933-2522');
  });

  it('should have no a11y violations', async () => {
    const { container } = render(
      <VolumeListCard language="en" t={mockT as any} volume={baseVolume} />
    );
    const results = await checkA11y(container);
    expect(results).toHaveNoViolations();
  });

  it('description toggle has role="button" and tabIndex=0', () => {
    const volumeWithDesc: IVolume = {
      ...baseVolume,
      description: { en: 'Desc', fr: 'Desc' },
    };
    render(<VolumeListCard language="en" t={mockT as any} volume={volumeWithDesc} />);
    const toggle = screen.getByRole('button', { name: /About/ });
    expect(toggle).toHaveAttribute('tabIndex', '0');
  });

  it('does not render title link when title equals formatted volume number', () => {
    const duplicateVolume: IVolume = {
      ...baseVolume,
      num: '7',
      title: { en: 'Volume 7', fr: 'Volume 7' },
    };
    const { container } = render(
      <VolumeListCard language="en" t={mockT as any} volume={duplicateVolume} />
    );
    expect(container.querySelector('.volumeCard-content-title')).not.toBeInTheDocument();
    // ...and the PDF link does not repeat it either
    expect(
      screen.getByRole('link', { name: 'Open PDF - Volume 7 (new window)' })
    ).toBeInTheDocument();
  });

  it('names the PDF link after the volume and warns about the new window', () => {
    render(<VolumeListCard language="en" t={mockT as any} volume={baseVolume} />);
    const link = screen.getByRole('link', {
      name: 'Open PDF - Volume 7 - English Volume Title (new window)',
    });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders title link when title differs from formatted volume number', () => {
    render(<VolumeListCard language="en" t={mockT as any} volume={baseVolume} />);
    expect(screen.getByRole('link', { name: 'English Volume Title' })).toBeInTheDocument();
  });
});

describe('VolumeTileCard', () => {
  it('renders the volume number in tile mode', () => {
    render(<VolumeTileCard language="en" t={mockT as any} volume={baseVolume} />);
    expect(screen.getByText(/Volume 7/)).toBeInTheDocument();
  });

  it('renders tile cover image when tileImageURL is provided', () => {
    const volumeWithImage: IVolume = {
      ...baseVolume,
      tileImageURL: 'https://example.com/cover.jpg',
    };
    render(<VolumeTileCard language="en" t={mockT as any} volume={volumeWithImage} />);
    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', 'https://example.com/cover.jpg');
  });

  it('renders fallback template when no tileImageURL', () => {
    render(<VolumeTileCard language="en" t={mockT as any} volume={baseVolume} journalCode="jpe" />);
    expect(screen.getByText('JPE')).toBeInTheDocument();
  });

  it('uses journalCode prop for display', () => {
    render(
      <VolumeTileCard language="en" t={mockT as any} volume={baseVolume} journalCode="test" />
    );
    expect(screen.getByText('TEST')).toBeInTheDocument();
  });

  it('renders year in tile mode', () => {
    render(<VolumeTileCard language="en" t={mockT as any} volume={baseVolume} />);
    expect(screen.getAllByText('2024').length).toBeGreaterThan(0);
  });

  it('should have no a11y violations', async () => {
    const { container } = render(
      <VolumeTileCard language="en" t={mockT as any} volume={baseVolume} />
    );
    const results = await checkA11y(container);
    expect(results).toHaveNoViolations();
  });

  it('does not render title link when title equals formatted volume number', () => {
    const duplicateVolume: IVolume = {
      ...baseVolume,
      num: '7',
      title: { en: 'Volume 7', fr: 'Volume 7' },
    };
    render(<VolumeTileCard language="en" t={mockT as any} volume={duplicateVolume} />);
    const titleLinks = document.querySelectorAll('.volumeCard-tile-text-title');
    expect(titleLinks).toHaveLength(0);
  });

  it('renders title link when title differs from formatted volume number', () => {
    render(<VolumeTileCard language="en" t={mockT as any} volume={baseVolume} />);
    expect(screen.getByRole('link', { name: 'English Volume Title' })).toBeInTheDocument();
  });

  it('names the PDF link after the volume type, number and title', () => {
    const special: IVolume = { ...baseVolume, types: ['special_issue'] };
    render(<VolumeTileCard language="en" t={mockT as any} volume={special} />);
    expect(
      screen.getByRole('link', {
        name: 'Open PDF - Special Issue 7 - English Volume Title (new window)',
      })
    ).toBeInTheDocument();
  });
});
