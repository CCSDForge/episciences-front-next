import React from 'react';
import Link from 'next/link';
import { PATHS } from '@/config/paths';
import { CaretRightIcon } from '@/components/icons';
import { IRecommendedArticle } from '@/services/recommendedArticles';
import SidebarCollapsibleWrapper from './SidebarCollapsibleWrapper';

interface RecommendedArticlesSectionProps {
  readonly articles?: IRecommendedArticle[];
  readonly title: string;
  readonly seeMoreLabel: string;
  readonly language: string;
}

/**
 * Sidebar block listing a few articles from the same volume.
 * Renders nothing when there is no article to recommend.
 */
export default function RecommendedArticlesSection({
  articles,
  title,
  seeMoreLabel,
  language,
}: RecommendedArticlesSectionProps): React.JSX.Element | null {
  if (!articles || articles.length === 0) return null;

  return (
    <SidebarCollapsibleWrapper
      title={title}
      initialOpen={true}
      className="articleDetailsSidebar-recommended"
    >
      <ul className="articleDetailsSidebar-recommended-list">
        {articles.map(article => (
          <li key={article.id}>
            <Link
              href={`/${language}/${PATHS.articles}/${article.id}`}
              className="articleDetailsSidebar-recommended-card"
            >
              <span className="articleDetailsSidebar-recommended-card-title">{article.title}</span>
              <span className="articleDetailsSidebar-recommended-card-seeMore" aria-hidden="true">
                {seeMoreLabel}
                <CaretRightIcon size={14} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </SidebarCollapsibleWrapper>
  );
}
