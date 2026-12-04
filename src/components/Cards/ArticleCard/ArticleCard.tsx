'use client';

import React from 'react';
import { TFunction } from 'i18next';
import MathJax from '@/components/MathJax/MathJax';
import { Link } from '@/components/Link/Link';
import { CaretUpBlackIcon, CaretDownBlackIcon } from '@/components/icons';
import './ArticleCard.scss';

import { PATHS } from '@/config/paths';
import { IArticle } from '@/types/article';
import { getArticleTypeLabel, getAbstractText } from '@/utils/article';
import { formatDate } from '@/utils/date';
import { AvailableLanguage } from '@/utils/i18n';
import ArticleCardActions from '@/components/ArticleCardActions/ArticleCardActions';

export interface IArticleCard extends IArticle {
  openedAbstract: boolean;
}

interface IArticleCardProps {
  readonly language: AvailableLanguage;
  readonly rvcode?: string;
  readonly t: TFunction<'translation', undefined>;
  readonly article: IArticleCard;
  readonly toggleAbstractCallback: () => void;
}

function ArticleCard({
  language,
  rvcode,
  t,
  article,
  toggleAbstractCallback,
}: IArticleCardProps): React.JSX.Element {
  const getArticlePath = () => {
    return `${PATHS.articles}/${article.id}`;
  };

  return (
    <div className="articleCard">
      {article.tag && <div className="articleCard-tag">{t(getArticleTypeLabel(article.tag))}</div>}
      <Link
        href={getArticlePath()}
        lang={language}
        className="articleCard-title"
        style={{ cursor: 'pointer', textDecoration: 'none', color: 'inherit' }}
      >
        <MathJax dynamic>{article.title}</MathJax>
      </Link>
      <div className="articleCard-authors">
        {article.authors.map(author => author.fullname).join(', ')}
      </div>
      {article.abstract && (
        <div className="articleCard-abstract">
          <button
            type="button"
            className={`articleCard-abstract-title ${!article.openedAbstract ? 'articleCard-abstract-title-closed' : ''}`}
            onClick={toggleAbstractCallback}
            aria-expanded={Boolean(article.openedAbstract)}
          >
            <div className="articleCard-abstract-title-text">{t('common.abstract')}</div>
            {article.openedAbstract ? (
              <CaretUpBlackIcon size={14} className="articleCard-abstract-title-caret" />
            ) : (
              <CaretDownBlackIcon size={14} className="articleCard-abstract-title-caret" />
            )}
          </button>
          <div
            className={`articleCard-abstract-content ${article.openedAbstract ? 'articleCard-abstract-content-opened' : ''}`}
          >
            <MathJax dynamic>{getAbstractText(article.abstract, language)}</MathJax>
          </div>
        </div>
      )}
      <div className="articleCard-anchor">
        <div className="articleCard-anchor-publicationDate">
          {`${t('common.publishedOn')} ${formatDate(article?.publicationDate!, language)}`}
        </div>
        <ArticleCardActions language={language} rvcode={rvcode} t={t} article={article} />
      </div>
    </div>
  );
}

// Memoize to prevent unnecessary re-renders when parent re-renders
export default React.memo(ArticleCard, (prevProps, nextProps) => {
  return (
    prevProps.article.id === nextProps.article.id &&
    prevProps.article.openedAbstract === nextProps.article.openedAbstract &&
    prevProps.language === nextProps.language &&
    prevProps.rvcode === nextProps.rvcode
  );
});
