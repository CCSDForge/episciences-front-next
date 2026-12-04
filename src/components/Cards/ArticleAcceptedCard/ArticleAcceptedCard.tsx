'use client';
import React from 'react';

import { Link } from '@/components/Link/Link';
import { TFunction } from 'i18next';
import MathJax from '@/components/MathJax/MathJax';
import { CaretUpBlackIcon, CaretDownBlackIcon, DownloadBlackIcon } from '@/components/icons';
import './ArticleAcceptedCard.scss';

import { IArticle } from '@/types/article';
import { getArticleTypeLabel, getAbstractText } from '@/utils/article';
import { formatDate } from '@/utils/date';
import { AvailableLanguage } from '@/utils/i18n';
import { getFileLinkLabel } from '@/utils/link-label';
import NewWindowNotice from '@/components/NewWindowNotice/NewWindowNotice';

export interface IArticleAcceptedCard extends IArticle {
  openedAbstract: boolean;
}

interface IArticleAcceptedCardProps {
  readonly language: AvailableLanguage;
  readonly t: TFunction<'translation', undefined>;
  readonly article: IArticleAcceptedCard;
  readonly toggleAbstractCallback: () => void;
}

function ArticleAcceptedCard({
  language,
  t,
  article,
  toggleAbstractCallback,
}: IArticleAcceptedCardProps): React.JSX.Element {
  return (
    <div className="articleAcceptedCard">
      {article.tag && (
        <div className="articleAcceptedCard-tag">{t(getArticleTypeLabel(article.tag))}</div>
      )}
      {article.docLink && (
        <Link href={article.docLink} target="_blank" rel="noopener noreferrer">
          <div className="articleAcceptedCard-title">
            <MathJax dynamic>{article.title}</MathJax>
            <NewWindowNotice label={t('components.header.newWindow')} />
          </div>
        </Link>
      )}
      <div className="articleAcceptedCard-authors">
        {article?.authors ? article.authors.map(author => author.fullname).join(', ') : ''}
      </div>
      {article.abstract && (
        <div className="articleAcceptedCard-abstract">
          <button
            type="button"
            className={`articleAcceptedCard-abstract-title ${!article.openedAbstract && 'articleAcceptedCard-abstract-title-closed'}`}
            onClick={toggleAbstractCallback}
            aria-expanded={Boolean(article.openedAbstract)}
          >
            <div className="articleAcceptedCard-abstract-title-text">{t('common.abstract')}</div>
            {article.openedAbstract ? (
              <CaretUpBlackIcon size={14} className="articleAcceptedCard-abstract-title-caret" />
            ) : (
              <CaretDownBlackIcon size={14} className="articleAcceptedCard-abstract-title-caret" />
            )}
          </button>
          <div
            className={`articleAcceptedCard-abstract-content ${article.openedAbstract && 'articleAcceptedCard-abstract-content-opened'}`}
          >
            <MathJax dynamic>{getAbstractText(article.abstract, language)}</MathJax>
          </div>
        </div>
      )}
      <div className="articleAcceptedCard-anchor">
        {article.acceptanceDate ? (
          <div className="articleAcceptedCard-anchor-acceptanceDate">{`${t('common.acceptedOn')} ${formatDate(article.acceptanceDate, language)}`}</div>
        ) : (
          <div className="articleAcceptedCard-anchor-acceptanceDate"></div>
        )}
        <div className="articleAcceptedCard-anchor-icons">
          {article.docLink && (
            <Link
              href={article.docLink}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={getFileLinkLabel(
                article.repositoryIdentifier || t('common.pdf'),
                article.title,
                t('components.header.newWindow')
              )}
            >
              <div className="articleAcceptedCard-anchor-icons-download">
                <DownloadBlackIcon
                  size={16}
                  className="articleAcceptedCard-anchor-icons-download-download-icon"
                />
                <div className="articleAcceptedCard-anchor-icons-download-text">
                  {article.repositoryIdentifier}
                </div>
              </div>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

// Memoize to prevent unnecessary re-renders
export default React.memo(ArticleAcceptedCard);
