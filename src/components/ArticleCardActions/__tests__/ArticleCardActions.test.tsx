import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { checkA11y } from '@/test-utils/axe-helper';
import ArticleCardActions from '../ArticleCardActions';
import { getCitations, copyToClipboardCitation, CITATION_TEMPLATE } from '@/utils/article';
import { useFetchArticleMetadataQuery } from '@/store/features/article/article.query';

vi.mock('@/components/icons', () => ({
  DownloadBlackIcon: () => <span data-testid="download-icon" />,
  QuoteBlackIcon: () => <span data-testid="quote-icon" />,
}));

vi.mock('@/store/features/article/article.query', () => ({
  useFetchArticleMetadataQuery: vi.fn(),
}));

vi.mock('@/utils/article', async importOriginal => {
  const actual = await importOriginal<typeof import('@/utils/article')>();
  return {
    ...actual,
    getCitations: vi.fn().mockResolvedValue([]),
    copyToClipboardCitation: vi.fn(),
  };
});

const mockT = vi.fn((key: string) => {
  const map: Record<string, string> = {
    'common.pdf': 'PDF',
    'common.cite': 'Cite',
    'common.loading': 'Loading...',
    'pages.articleDetails.download.openPDF': 'Open PDF',
    'components.header.newWindow': '(new window)',
  };
  return map[key] ?? key;
});

const article = { id: 7, title: 'On Graphs', pdfLink: 'https://example.com/7.pdf' };
const citations = [
  { key: CITATION_TEMPLATE.APA, citation: 'Doe, J. (2024). On Graphs.' },
  { key: CITATION_TEMPLATE.BIBTEX, citation: '@article{doe2024}' },
];

const renderActions = (props: Partial<React.ComponentProps<typeof ArticleCardActions>> = {}) =>
  render(
    <>
      <ArticleCardActions
        language="en"
        rvcode="testjournal"
        t={mockT as any}
        article={article}
        {...props}
      />
      <button type="button">Outside</button>
    </>
  );

const citeTrigger = () => screen.getByRole('button', { name: 'Cite - On Graphs' });

beforeEach(() => {
  vi.mocked(useFetchArticleMetadataQuery).mockReturnValue({ data: undefined } as any);
  vi.mocked(getCitations).mockResolvedValue([]);
  vi.mocked(copyToClipboardCitation).mockClear();
});

describe('ArticleCardActions', () => {
  describe('PDF link', () => {
    it('links to the download route, naming the article and the new window', () => {
      renderActions();
      const link = screen.getByRole('link', { name: 'Open PDF - On Graphs (new window)' });
      expect(link).toHaveAttribute('href', '/en/articles/7/download');
      expect(link.querySelector('.articleCardActions-action')).toBeInTheDocument();
    });

    it('is omitted when the article has no PDF', () => {
      renderActions({ article: { id: 7, title: 'On Graphs' } });
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('shares the action class with the Cite trigger so both get the same color', () => {
      const { container } = renderActions();
      expect(container.querySelectorAll('.articleCardActions-action')).toHaveLength(2);
    });
  });

  describe('Cite disclosure', () => {
    it('is not rendered without an article id', () => {
      renderActions({ article: { id: 0, title: 'On Graphs' } });
      expect(screen.queryByRole('button', { name: /cite/i })).not.toBeInTheDocument();
    });

    it('exposes a collapsed disclosure controlling a hidden panel', () => {
      renderActions();
      const trigger = citeTrigger();
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      const panel = document.getElementById(trigger.getAttribute('aria-controls')!);
      expect(panel).not.toBeNull();
      expect(panel).not.toBeVisible();
    });

    it('opens on keyboard activation and lists citation formats as buttons', async () => {
      vi.mocked(useFetchArticleMetadataQuery).mockReturnValue({
        data: 'csl',
        isSuccess: true,
      } as any);
      vi.mocked(getCitations).mockResolvedValue(citations);
      const user = userEvent.setup();
      renderActions();

      citeTrigger().focus();
      await user.keyboard('{Enter}');

      expect(citeTrigger()).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('group', { name: 'Cite' })).toBeVisible();
      await waitFor(() => expect(screen.getByRole('button', { name: 'APA' })).toBeVisible());
      expect(screen.getByRole('button', { name: 'BibTeX' })).toBeVisible();
    });

    it('stays open when the click follows the hover that opened it', async () => {
      const user = userEvent.setup();
      renderActions();
      await user.click(citeTrigger());
      expect(citeTrigger()).toHaveAttribute('aria-expanded', 'true');
    });

    it('announces the loading state through a status region', async () => {
      const user = userEvent.setup();
      renderActions();
      await user.click(citeTrigger());
      expect(screen.getByRole('status')).toHaveTextContent('Loading...');
    });

    it('copies the citation and moves focus back to the trigger', async () => {
      vi.mocked(useFetchArticleMetadataQuery).mockReturnValue({
        data: 'csl',
        isSuccess: true,
      } as any);
      vi.mocked(getCitations).mockResolvedValue(citations);
      const user = userEvent.setup();
      renderActions();

      citeTrigger().focus();
      await user.keyboard('{Enter}');
      await waitFor(() => expect(screen.getByRole('button', { name: 'APA' })).toBeVisible());
      await user.tab();
      expect(screen.getByRole('button', { name: 'APA' })).toHaveFocus();
      await user.keyboard('{Enter}');

      expect(copyToClipboardCitation).toHaveBeenCalledWith(citations[0], mockT);
      expect(citeTrigger()).toHaveAttribute('aria-expanded', 'false');
      expect(citeTrigger()).toHaveFocus();
    });

    it('closes on Escape and returns focus to the trigger', async () => {
      vi.mocked(useFetchArticleMetadataQuery).mockReturnValue({
        data: 'csl',
        isSuccess: true,
      } as any);
      vi.mocked(getCitations).mockResolvedValue(citations);
      const user = userEvent.setup();
      renderActions();

      citeTrigger().focus();
      await user.keyboard('{Enter}');
      await waitFor(() => expect(screen.getByRole('button', { name: 'APA' })).toBeVisible());
      await user.tab();
      await user.keyboard('{Escape}');

      expect(citeTrigger()).toHaveAttribute('aria-expanded', 'false');
      expect(citeTrigger()).toHaveFocus();
    });

    it('closes on Escape when opened by hover without stealing focus', async () => {
      const user = userEvent.setup();
      renderActions();
      const outside = screen.getByRole('button', { name: 'Outside' });
      outside.focus();

      await user.hover(citeTrigger());
      expect(citeTrigger()).toHaveAttribute('aria-expanded', 'true');
      await user.keyboard('{Escape}');

      expect(citeTrigger()).toHaveAttribute('aria-expanded', 'false');
      expect(outside).toHaveFocus();
    });

    it('closes when keyboard focus moves outside the component', async () => {
      const user = userEvent.setup();
      renderActions();

      citeTrigger().focus();
      await user.keyboard('{Enter}');
      expect(citeTrigger()).toHaveAttribute('aria-expanded', 'true');

      screen.getByRole('button', { name: 'Outside' }).focus();
      await waitFor(() => expect(citeTrigger()).toHaveAttribute('aria-expanded', 'false'));
    });
  });

  describe('accessibility', () => {
    it('has no a11y violations when closed', async () => {
      const { container } = renderActions();
      expect(await checkA11y(container)).toHaveNoViolations();
    });

    it('has no a11y violations when open with citations', async () => {
      vi.mocked(useFetchArticleMetadataQuery).mockReturnValue({
        data: 'csl',
        isSuccess: true,
      } as any);
      vi.mocked(getCitations).mockResolvedValue(citations);
      const user = userEvent.setup();
      const { container } = renderActions();

      await user.click(citeTrigger());
      await waitFor(() => expect(screen.getByRole('button', { name: 'APA' })).toBeVisible());
      expect(await checkA11y(container)).toHaveNoViolations();
    });
  });
});
