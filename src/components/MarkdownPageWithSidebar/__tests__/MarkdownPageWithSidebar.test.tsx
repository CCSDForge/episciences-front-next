import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import MarkdownPageWithSidebar from '../MarkdownPageWithSidebar';
import { BreadcrumbItem } from '@/utils/breadcrumbs';

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: {
      language: 'en',
      changeLanguage: vi.fn(),
    },
  }),
}));

// Mock redux hooks
vi.mock('@/hooks/store', () => ({
  useAppSelector: () => 'journal-code',
}));

// Mock next/image
vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: any) => <img src={src} alt={alt} {...props} />,
}));

// Mock the MathJax component
vi.mock('@/components/MathJax/MathJax', () => ({
  default: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

describe('MarkdownPageWithSidebar', () => {
  const mockBreadcrumbLabels: { parents: BreadcrumbItem[]; current: string } = {
    parents: [{ path: '/', label: 'Home >' }],
    current: 'Test Page',
  };

  const mockContent = `
## Section 1
Content for section 1

### Subsection 1.1
Content for subsection 1.1

## Section 2
Content for section 2
  `.trim();

  beforeEach(() => {
    // Clear location hash before each test
    window.location.hash = '';
  });

  it('renders title and breadcrumbs correctly', () => {
    render(
      <MarkdownPageWithSidebar
        content={mockContent}
        title="Test Page"
        breadcrumbLabels={mockBreadcrumbLabels}
      />
    );

    expect(screen.getByRole('heading', { name: 'Test Page', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Home >')).toBeInTheDocument();
  });

  it('parses markdown into sections with correct IDs', async () => {
    render(
      <MarkdownPageWithSidebar
        content={mockContent}
        title="Test Page"
        breadcrumbLabels={mockBreadcrumbLabels}
      />
    );

    // Check that H2 sections are rendered with IDs
    await waitFor(() => {
      const section1 = document.getElementById('section-1');
      const section2 = document.getElementById('section-2');
      expect(section1).toBeInTheDocument();
      expect(section2).toBeInTheDocument();
    });
  });

  it('generates sidebar with headers and sub-headers', async () => {
    const { container } = render(
      <MarkdownPageWithSidebar
        content={mockContent}
        title="Test Page"
        breadcrumbLabels={mockBreadcrumbLabels}
      />
    );

    // Check that sidebar headers are rendered in the aboutSidebar element
    await waitFor(() => {
      const sidebar = container.querySelector('.aboutSidebar');
      expect(sidebar).toBeInTheDocument();
      expect(sidebar?.textContent).toContain('Section 1');
      expect(sidebar?.textContent).toContain('Section 2');
      expect(sidebar?.textContent).toContain('Subsection 1.1');
    });
  });

  it('toggles section collapse/expand on click', async () => {
    render(
      <MarkdownPageWithSidebar
        content={mockContent}
        title="Test Page"
        breadcrumbLabels={mockBreadcrumbLabels}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Section 1', level: 2 })).toBeInTheDocument();
    });

    // Find the section header button (inside the section <h2>)
    const sectionHeader = screen
      .getAllByRole('button')
      .find(el => el.textContent?.includes('Section 1'));

    expect(sectionHeader).toBeInTheDocument();
    expect(sectionHeader).toHaveAttribute('aria-expanded', 'true');

    // Click to collapse
    fireEvent.click(sectionHeader!);

    await waitFor(() => {
      expect(sectionHeader).toHaveAttribute('aria-expanded', 'false');
    });

    // Click to expand again
    fireEvent.click(sectionHeader!);

    await waitFor(() => {
      expect(sectionHeader).toHaveAttribute('aria-expanded', 'true');
    });
  });

  it('toggles section with keyboard (Enter key)', async () => {
    const user = userEvent.setup();
    render(
      <MarkdownPageWithSidebar
        content={mockContent}
        title="Test Page"
        breadcrumbLabels={mockBreadcrumbLabels}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Section 1', level: 2 })).toBeInTheDocument();
    });

    const sectionHeader = screen
      .getAllByRole('button')
      .find(el => el.textContent?.includes('Section 1'));

    expect(sectionHeader).toHaveAttribute('aria-expanded', 'true');

    // Press Enter to collapse (native button: Enter triggers a click)
    sectionHeader!.focus();
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(sectionHeader).toHaveAttribute('aria-expanded', 'false');
    });
  });

  it('toggles section with keyboard (Space key)', async () => {
    const user = userEvent.setup();
    render(
      <MarkdownPageWithSidebar
        content={mockContent}
        title="Test Page"
        breadcrumbLabels={mockBreadcrumbLabels}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Section 1', level: 2 })).toBeInTheDocument();
    });

    const sectionHeader = screen
      .getAllByRole('button')
      .find(el => el.textContent?.includes('Section 1'));

    expect(sectionHeader).toHaveAttribute('aria-expanded', 'true');

    // Press Space to collapse (native button: Space triggers a click)
    sectionHeader!.focus();
    await user.keyboard(' ');

    await waitFor(() => {
      expect(sectionHeader).toHaveAttribute('aria-expanded', 'false');
    });
  });

  it('displays loader when isLoading is true', () => {
    render(
      <MarkdownPageWithSidebar
        content={mockContent}
        title="Test Page"
        isLoading={true}
        breadcrumbLabels={mockBreadcrumbLabels}
      />
    );

    // Check for loader (assuming Loader component renders with a specific class or text)
    expect(document.querySelector('.loader')).toBeInTheDocument();
  });

  it('displays no content message when content is empty', () => {
    render(
      <MarkdownPageWithSidebar
        content=""
        title="Test Page"
        breadcrumbLabels={mockBreadcrumbLabels}
        noContentMessage="No content available"
      />
    );

    expect(screen.getByText('No content available')).toBeInTheDocument();
  });

  it('generates correct IDs for H3 anchors', async () => {
    render(
      <MarkdownPageWithSidebar
        content={mockContent}
        title="Test Page"
        breadcrumbLabels={mockBreadcrumbLabels}
      />
    );

    await waitFor(() => {
      const subsection = document.getElementById('subsection-11');
      expect(subsection).toBeInTheDocument();
      expect(subsection?.tagName).toBe('H3');
    });
  });

  it('has correct ARIA attributes on sections', async () => {
    render(
      <MarkdownPageWithSidebar
        content={mockContent}
        title="Test Page"
        breadcrumbLabels={mockBreadcrumbLabels}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Section 1', level: 2 })).toBeInTheDocument();
    });

    const sectionHeader = screen
      .getAllByRole('button')
      .find(el => el.textContent?.includes('Section 1'));

    expect(sectionHeader?.tagName).toBe('BUTTON');
    expect(sectionHeader).toHaveAttribute('type', 'button');
    expect(sectionHeader?.closest('h2')).toHaveAttribute('id');
    expect(sectionHeader).toHaveAttribute('aria-expanded');
    expect(sectionHeader).toHaveAttribute('aria-controls');
  });

  it('handles URL hash navigation on mount', async () => {
    // Set a hash before rendering
    window.location.hash = '#section-1';

    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    render(
      <MarkdownPageWithSidebar
        content={mockContent}
        title="Test Page"
        breadcrumbLabels={mockBreadcrumbLabels}
      />
    );

    await waitFor(
      () => {
        expect(scrollIntoViewMock).toHaveBeenCalled();
      },
      { timeout: 500 }
    );
  });

  describe('image URL resolution', () => {
    // Neutralise NEXT_PUBLIC_JOURNAL_RVCODE so tests don't depend on the shell env
    // (e.g. `make test` exports every variable from .env.local).
    beforeEach(() => {
      vi.stubEnv('NEXT_PUBLIC_JOURNAL_RVCODE', '');
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    // next/image's real loader rewrites `src` to `/_next/image?url=<encoded>&...`,
    // so assert on the encoded target URL it was given rather than an exact match.
    it('rewrites journal-relative "/public/" image paths through getMarkdownImageURL', async () => {
      const { container } = render(
        <MarkdownPageWithSidebar
          content={'## Section 1\n\n![alt text](/public/logo.png)'}
          title="Test Page"
          breadcrumbLabels={mockBreadcrumbLabels}
        />
      );

      await waitFor(() => {
        const img = container.querySelector('img');
        expect(img?.getAttribute('src')).toBe(
          'https://journal-code.episciences.org/public/logo.png'
        );
      });
    });

    it('resolves root-relative "/<journal>/resources/" paths against the journal host', async () => {
      const { container } = render(
        <MarkdownPageWithSidebar
          content={'## Section 1\n\n![alt text](/journal-code/resources/asds.jpg)'}
          title="Test Page"
          breadcrumbLabels={mockBreadcrumbLabels}
        />
      );

      await waitFor(() => {
        const img = container.querySelector('img');
        expect(img?.getAttribute('src')).toBe(
          'https://journal-code.episciences.org/journal-code/resources/asds.jpg'
        );
      });
    });

    it('prefers NEXT_PUBLIC_JOURNAL_RVCODE over the store when resolving the host', async () => {
      vi.stubEnv('NEXT_PUBLIC_JOURNAL_RVCODE', 'arima-preprod');
      try {
        const { container } = render(
          <MarkdownPageWithSidebar
            content={'## Section 1\n\n![alt text](/arima-preprod/resources/a.jpg)'}
            title="Test Page"
            breadcrumbLabels={mockBreadcrumbLabels}
          />
        );

        await waitFor(() => {
          expect(container.querySelector('img')?.getAttribute('src')).toBe(
            'https://arima-preprod.episciences.org/arima-preprod/resources/a.jpg'
          );
        });
      } finally {
        vi.unstubAllEnvs();
      }
    });

    it('leaves an already-absolute external image URL untouched', async () => {
      const { container } = render(
        <MarkdownPageWithSidebar
          content={'## Section 1\n\n![alt text](https://cdn.example.com/logo.png)'}
          title="Test Page"
          breadcrumbLabels={mockBreadcrumbLabels}
        />
      );

      await waitFor(() => {
        const img = container.querySelector('img');
        expect(img?.getAttribute('src')).toBe('https://cdn.example.com/logo.png');
        expect(img?.getAttribute('src')).not.toContain('episciences.org');
      });
    });
  });
});
