import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { vi } from 'vitest';
import ArticleDetailsServer, { hasDisplayableKeywords } from '../ArticleDetailsServer';
import { IArticle } from '@/types/article';

// Components under test render <Link>, which calls useTranslation(); provide a
// stub so react-i18next doesn't warn about a missing i18next instance.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

vi.mock('next/navigation', () => ({
  useParams: vi.fn(() => ({})),
  usePathname: vi.fn(() => '/articles/1'),
}));

// Mock next/image
vi.mock('next/image', () => ({
  default: ({ src, alt, fill, ...props }: any) => (
    <img src={src} alt={alt} data-fill={fill ? 'true' : undefined} {...props} />
  ),
}));

vi.mock('@/components/MathJax/MathJax', () => ({
  default: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock('../components/ArticleDetailsSidebarServer', () => ({
  default: () => <div data-testid="article-details-sidebar-server" />,
}));

vi.mock('../components/CollapsibleInstitutions', () => ({
  default: ({ authors }: { authors: unknown[] }) => (
    <div data-testid="collapsible-institutions">{authors.length} authors</div>
  ),
}));

vi.mock('../components/AbstractSection', () => ({
  default: () => <div data-testid="abstract-section" />,
}));

vi.mock('../components/KeywordsSection', () => ({
  default: () => <div data-testid="keywords-section" />,
}));

vi.mock('../components/ClassificationsSection', () => ({
  default: () => <div data-testid="classifications-section" />,
}));

vi.mock('../components/LinkedPublicationsSectionServer', () => ({
  default: () => <div data-testid="linked-publications-section" />,
}));

vi.mock('../components/CitedBySection', () => ({
  default: () => <div data-testid="cited-by-section" />,
}));

vi.mock('../components/ReferencesSection', () => ({
  default: () => <div data-testid="references-section" />,
}));

vi.mock('../components/PreviewSection', () => ({
  default: () => <div data-testid="preview-section" />,
}));

const translations = {
  pages: {
    home: { title: 'Home' },
    articles: { title: 'Articles' },
    articleDetails: {
      sections: {
        graphicalAbstract: 'Graphical abstract',
        abstract: 'Abstract',
        keywords: 'Keywords',
        mscClassifications: 'MSC',
        linkedPublications: 'Linked publications',
        citedBy: 'Cited by',
        preview: 'Preview',
        references: 'References',
      },
    },
    common: { content: 'Content' },
  },
  common: { content: 'Content' },
} as never;

const baseArticle: IArticle = {
  id: 1,
  title: 'Sample Article',
  authors: [{ fullname: 'Jane Doe', institutions: [{ name: 'MIT' } as never] }],
  publicationDate: '2024-01-01',
  repositoryName: 'HAL',
  repositoryIdentifier: 'hal-1',
  doi: '10.1234/abc',
};

describe('ArticleDetailsServer', () => {
  it('renders the article title and sidebar', () => {
    render(
      <ArticleDetailsServer
        article={baseArticle}
        id="1"
        translations={translations}
        language="en"
      />
    );

    expect(screen.getAllByText('Sample Article').length).toBeGreaterThan(0);
    expect(screen.getByTestId('article-details-sidebar-server')).toBeInTheDocument();
  });

  it('groups authors and institutions via CollapsibleInstitutions', () => {
    render(
      <ArticleDetailsServer
        article={baseArticle}
        id="1"
        translations={translations}
        language="en"
      />
    );

    expect(screen.getAllByTestId('collapsible-institutions')[0]).toHaveTextContent('1 authors');
  });

  it('renders a single title + authors block, before the sidebar and then the sections', () => {
    render(
      <ArticleDetailsServer
        article={{ ...baseArticle, pdfLink: 'https://example.org/file.pdf' }}
        id="1"
        translations={translations}
        language="en"
      />
    );

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByTestId('collapsible-institutions')).toHaveLength(1);

    // DOM order = reading order (no `row-reverse`): header, sidebar, article sections.
    const content = document.querySelector('.articleDetails-content') as HTMLElement;
    expect(
      Array.from(content.children).map(
        child => child.className || child.getAttribute('data-testid')
      )
    ).toEqual([
      'articleDetails-content-header',
      'article-details-sidebar-server',
      'articleDetails-content-article',
    ]);
    // Each article section title is an <h2> (accordion pattern), below the single <h1>.
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });

  it('renders "No authors" branch absent when authors is empty', () => {
    render(
      <ArticleDetailsServer
        article={{ ...baseArticle, authors: [] }}
        id="1"
        translations={translations}
        language="en"
      />
    );

    expect(screen.queryByTestId('collapsible-institutions')).not.toBeInTheDocument();
  });

  it('renders the article type tag using a matching articleTypes label', () => {
    render(
      <ArticleDetailsServer
        article={{ ...baseArticle, tag: 'article' }}
        id="1"
        translations={translations}
        language="en"
      />
    );

    expect(document.querySelector('.articleDetails-tag')).toBeInTheDocument();
  });

  it('falls back to the "other" label for an unknown article type', () => {
    render(
      <ArticleDetailsServer
        article={{ ...baseArticle, tag: 'dataset' }}
        id="1"
        translations={translations}
        language="en"
      />
    );

    const tag = document.querySelector('.articleDetails-tag');
    expect(tag).toBeInTheDocument();
    expect(tag).not.toHaveTextContent('pages.articles.types.dataset');
  });

  it('renders the graphical abstract image when rvcode and graphicalAbstract are present', () => {
    render(
      <ArticleDetailsServer
        article={{ ...baseArticle, graphicalAbstract: 'fig1.png' }}
        id="1"
        journalId="epijinfo"
        translations={translations}
        language="en"
      />
    );

    const box = document.querySelector(
      '.articleDetails-content-article-section-content-graphicalAbstract'
    );
    const img = box?.querySelector('img');
    expect(img).toHaveAttribute(
      'src',
      'https://epijinfo.episciences.org/public/documents/1/fig1.png'
    );
    // Fills a reserved box (no CLS) and is fetched early (Desktop LCP element).
    expect(img).toHaveAttribute('data-fill', 'true');
    expect(img).toHaveAttribute('loading', 'eager');
    expect(img).toHaveAttribute('fetchpriority', 'high');
    expect(img).not.toHaveAttribute('width');
    expect(img).not.toHaveAttribute('height');
  });

  it('renders the abstract section only when article.abstract is present', () => {
    const { rerender } = render(
      <ArticleDetailsServer
        article={baseArticle}
        id="1"
        translations={translations}
        language="en"
      />
    );
    expect(screen.queryByTestId('abstract-section')).not.toBeInTheDocument();

    rerender(
      <ArticleDetailsServer
        article={{ ...baseArticle, abstract: 'An abstract' }}
        id="1"
        translations={translations}
        language="en"
      />
    );
    expect(screen.getByTestId('abstract-section')).toBeInTheDocument();
  });

  it('renders the preview section when the article has a pdfLink', () => {
    render(
      <ArticleDetailsServer
        article={{ ...baseArticle, pdfLink: 'https://example.com/a.pdf' }}
        id="1"
        translations={translations}
        language="en"
      />
    );

    expect(screen.getByTestId('preview-section')).toBeInTheDocument();
  });

  it('embeds a JSON-LD script tag describing the article', () => {
    const { container } = render(
      <ArticleDetailsServer
        article={baseArticle}
        id="1"
        translations={translations}
        language="en"
      />
    );

    const script = container.querySelector('script[type="application/ld+json"]');
    expect(script).toBeInTheDocument();
    expect(script?.innerHTML).toContain('ScholarlyArticle');
  });

  it('renders signposting <link> tags hoisted to the document head', () => {
    render(
      <ArticleDetailsServer
        article={baseArticle}
        id="1"
        translations={translations}
        language="en"
      />
    );

    expect(document.head.querySelector('link[rel="linkset"]')).toBeInTheDocument();
  });
});

describe('hasDisplayableKeywords', () => {
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a plain string', 'keyword'],
    ['an empty array', []],
    ['an array of blank or non-string values', ['  ', 42, null]],
    ['an empty object', {}],
    ['an object with only empty or blank values', { en: [], '0': '   ', fr: [42] }],
  ])('returns false for %s', (_label, keywords) => {
    expect(hasDisplayableKeywords(keywords)).toBe(false);
  });

  it.each([
    ['a flat array', ['graph theory']],
    ['a language-keyed array', { en: ['alpha'] }],
    ['a language-keyed plain string', { en: 'alpha' }],
    ['only untagged strings under numeric keys', { '0': '[MATH]Mathematics', '1': '[INFO]CS' }],
  ])('returns true for %s', (_label, keywords) => {
    expect(hasDisplayableKeywords(keywords)).toBe(true);
  });
});

describe('ArticleDetailsServer keywords section', () => {
  const renderWithKeywords = (keywords: IArticle['keywords']) =>
    render(
      <ArticleDetailsServer
        article={{ ...baseArticle, keywords }}
        id="1"
        translations={translations}
        language="en"
      />
    );

  it('renders the section when keywords are only untagged strings (numeric keys)', () => {
    renderWithKeywords({ '0': '[MATH]Mathematics', '1': '[INFO]CS' } as never);
    expect(screen.getByTestId('keywords-section')).toBeInTheDocument();
  });

  it('hides the section when keywords contain nothing displayable', () => {
    renderWithKeywords({ en: [], '0': '  ' } as never);
    expect(screen.queryByTestId('keywords-section')).not.toBeInTheDocument();
  });
});
