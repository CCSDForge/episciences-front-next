import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useRouter, useSearchParams } from 'next/navigation';
import SectionsClient from './SectionsClient';
import { ISection } from '@/types/section';
import { fetchSections } from '@/services/section';

vi.mock('@/services/section', () => ({
  fetchSections: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'fr', changeLanguage: vi.fn() },
  }),
}));

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ push: vi.fn() })),
  useParams: vi.fn(() => ({})),
  usePathname: vi.fn(() => '/sections'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));

vi.mock('@/hooks/store', () => ({
  useAppSelector: (selector: any) =>
    selector({
      i18nReducer: { language: 'fr' },
      journalReducer: { currentJournal: { code: 'journal', name: 'Journal' } },
    }),
}));

vi.mock('@/components/MathJax/MathJax', () => ({
  default: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

const mockSections: ISection[] = [
  { id: 1, title: { fr: 'Section 1', en: 'Section 1' }, articles: [] } as unknown as ISection,
  { id: 2, title: { fr: 'Section 2', en: 'Section 2' }, articles: [] } as unknown as ISection,
];

const initialSections = {
  data: mockSections,
  totalItems: 2,
  articlesCount: 5,
};

describe('SectionsClient', () => {
  beforeEach(() => {
    vi.mocked(fetchSections).mockClear();
  });

  it('renders the provided sections', () => {
    render(<SectionsClient initialSections={initialSections} initialPage={1} lang="fr" />);

    expect(screen.getByText(/Section 1/)).toBeInTheDocument();
    expect(screen.getByText(/Section 2/)).toBeInTheDocument();
  });

  it('renders the plural sections and articles counts', () => {
    render(<SectionsClient initialSections={initialSections} initialPage={1} lang="fr" />);

    expect(screen.getByText('2 common.sections')).toBeInTheDocument();
    expect(screen.getByText('5 common.articles')).toBeInTheDocument();
  });

  it('renders the singular counts when there is exactly one section/article', () => {
    render(
      <SectionsClient
        initialSections={{ data: [mockSections[0]], totalItems: 1, articlesCount: 1 }}
        initialPage={1}
        lang="fr"
      />
    );

    expect(screen.getByText('1 common.section')).toBeInTheDocument();
    expect(screen.getByText('1 common.article')).toBeInTheDocument();
  });

  it('renders no counts when initialSections is null', () => {
    render(<SectionsClient initialSections={null} initialPage={1} lang="fr" />);

    expect(screen.queryByText(/common.sections/)).not.toBeInTheDocument();
    expect(screen.queryByText(/common.articles/)).not.toBeInTheDocument();
  });

  it('omits the articles count when articlesCount is absent', () => {
    render(
      <SectionsClient
        initialSections={{ data: mockSections, totalItems: 2 }}
        initialPage={1}
        lang="fr"
      />
    );

    expect(screen.queryByText(/common.articles/)).not.toBeInTheDocument();
  });

  it('uses custom breadcrumb labels when provided', () => {
    render(
      <SectionsClient
        initialSections={initialSections}
        initialPage={1}
        lang="fr"
        breadcrumbLabels={{ home: 'Accueil', content: 'Contenu', sections: 'Rubriques' }}
      />
    );

    expect(screen.getAllByText('Rubriques').length).toBeGreaterThan(0);
  });

  it('navigates to the requested page and scrolls to top on pagination click', () => {
    const mockPush = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push: mockPush } as any);
    const scrollToSpy = vi.fn();
    window.scrollTo = scrollToSpy;

    const manySections = Array.from({ length: 25 }, (_, i) => ({
      id: i + 1,
      title: { fr: `Section ${i + 1}`, en: `Section ${i + 1}` },
      articles: [],
    })) as unknown as ISection[];

    render(
      <SectionsClient
        initialSections={{ data: manySections, totalItems: 25 }}
        initialPage={1}
        lang="fr"
      />
    );

    const nextButton = screen.getByLabelText('components.pagination.next');
    fireEvent.click(nextButton);

    expect(mockPush).toHaveBeenCalledWith('/sections?page=2');
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('fetches the requested page from the API when the URL page differs from the initial page', async () => {
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams('page=3') as any);

    const page3Sections = [
      { id: 21, title: { fr: 'Section 21', en: 'Section 21' }, articles: [] },
    ] as unknown as ISection[];
    vi.mocked(fetchSections).mockResolvedValue({
      data: page3Sections,
      totalItems: 25,
      articlesCount: 0,
    });

    render(
      <SectionsClient initialSections={initialSections} initialPage={1} lang="fr" />
    );

    await waitFor(() => {
      expect(fetchSections).toHaveBeenCalledWith({ rvcode: 'journal', page: 3, itemsPerPage: 10 });
    });

    expect(await screen.findByText(/Section 21/)).toBeInTheDocument();
    expect(screen.queryByText(/Section 1$/)).not.toBeInTheDocument();

    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams() as any);
  });

  it('does not refetch when the URL page matches the initial page', () => {
    render(<SectionsClient initialSections={initialSections} initialPage={1} lang="fr" />);

    expect(fetchSections).not.toHaveBeenCalled();
  });
});
