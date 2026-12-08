import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import RecommendedArticlesSection from '../RecommendedArticlesSection';

const articles = [
  { id: 12, title: 'First recommended article' },
  { id: 34, title: 'Second recommended article' },
];

const renderSection = (
  props: Partial<React.ComponentProps<typeof RecommendedArticlesSection>> = {}
) =>
  render(
    <RecommendedArticlesSection
      articles={articles}
      title="Articles recommandés"
      seeMoreLabel="Voir plus"
      language="fr"
      {...props}
    />
  );

describe('RecommendedArticlesSection', () => {
  it('renders nothing when there are no articles', () => {
    const { container: empty } = renderSection({ articles: [] });
    expect(empty).toBeEmptyDOMElement();
  });

  it('renders nothing when articles are undefined', () => {
    const { container } = renderSection({ articles: undefined });
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the translated title and one list item per article', () => {
    renderSection();
    expect(screen.getByRole('button', { name: 'Articles recommandés' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('links each card to the localized article page, named by its title only', () => {
    renderSection();
    const link = screen.getByRole('link', { name: 'First recommended article' });
    expect(link).toHaveAttribute('href', '/fr/articles/12');
    expect(screen.getByRole('link', { name: 'Second recommended article' })).toHaveAttribute(
      'href',
      '/fr/articles/34'
    );
  });

  it('shows the translated "see more" text but hides it from assistive technologies', () => {
    renderSection();
    const seeMore = screen.getAllByText('Voir plus')[0];
    expect(seeMore).toHaveAttribute('aria-hidden', 'true');
  });

  it('is collapsible with aria-expanded / aria-controls', async () => {
    const user = userEvent.setup();
    renderSection();
    const toggle = screen.getByRole('button', { name: 'Articles recommandés' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    const contentId = toggle.getAttribute('aria-controls');
    expect(contentId).toBeTruthy();
    const content = document.getElementById(contentId as string);
    expect(content).toHaveClass('articleDetailsSidebar-recommended-content-opened');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(content).not.toHaveClass('articleDetailsSidebar-recommended-content-opened');
  });
});
