'use client';

import { memo, useId } from 'react';
import { Link } from '@/components/Link/Link';
import { TFunction } from 'i18next';
import MathJax from '@/components/MathJax/MathJax';
import { CaretUpBlackIcon, CaretDownBlackIcon } from '@/components/icons';
import './VolumeArticleCard.scss';

import { PATHS } from '@/config/paths';
import { IArticle } from '@/types/article';
import { getArticleTypeLabel, getAbstractText } from '@/utils/article';
import { formatDate } from '@/utils/date';
import { AvailableLanguage } from '@/utils/i18n';
import ArticleCardActions from '@/components/ArticleCardActions/ArticleCardActions';

interface IVolumeArticleCardProps {
  readonly language: AvailableLanguage;
  readonly rvcode?: string;
  readonly t: TFunction<'translation', undefined>;
  readonly article: IArticle;
  /** Controlled by the list so that "Show all abstracts" can expand every card. */
  readonly openedAbstract: boolean;
  /** Receives the article id, so the parent can pass one stable callback to every card. */
  readonly onToggleAbstract: (articleId: number) => void;
}

function VolumeArticleCard({
  language,
  rvcode,
  t,
  article,
  openedAbstract,
  onToggleAbstract,
}: IVolumeArticleCardProps): React.JSX.Element {
  const articlePath = `/${PATHS.articles}/${article.id}`.replace(/\/\/+/g, '/');

  const abstractId = useId();
  const toggleAbstract = (): void => onToggleAbstract(article.id);

  return (
    <div className="volumeArticleCard">
      {article.tag && (
        <div className="volumeArticleCard-tag">{t(getArticleTypeLabel(article.tag))}</div>
      )}
      <Link
        href={articlePath}
        lang={language}
        className="volumeArticleCard-title"
        style={{ cursor: 'pointer', textDecoration: 'none', color: 'inherit' }}
      >
        <MathJax dynamic>{article.title}</MathJax>
      </Link>
      <div className="volumeArticleCard-authors">
        {article.authors.map(author => author.fullname).join(', ')}
      </div>
      {article.abstract && (
        <div className="volumeArticleCard-abstract">
          <button
            type="button"
            className={`volumeArticleCard-abstract-title ${openedAbstract ? '' : 'volumeArticleCard-abstract-title-closed'}`}
            onClick={toggleAbstract}
            aria-expanded={openedAbstract}
            aria-controls={abstractId}
          >
            <span className="volumeArticleCard-abstract-title-text">{t('common.abstract')}</span>
            {openedAbstract ? (
              <CaretUpBlackIcon size={14} className="volumeArticleCard-abstract-title-caret" />
            ) : (
              <CaretDownBlackIcon size={14} className="volumeArticleCard-abstract-title-caret" />
            )}
          </button>
          <div
            id={abstractId}
            className={`volumeArticleCard-abstract-content ${openedAbstract ? 'volumeArticleCard-abstract-content-opened' : ''}`}
          >
            <MathJax dynamic>{getAbstractText(article.abstract, language)}</MathJax>
          </div>
        </div>
      )}
      <div className="volumeArticleCard-anchor">
        <div className="volumeArticleCard-anchor-publicationDate">
          {`${t('common.publishedOn')} ${formatDate(article?.publicationDate!, language)}`}
        </div>
        <ArticleCardActions language={language} rvcode={rvcode} t={t} article={article} />
      </div>
    </div>
  );
}

export default memo(VolumeArticleCard);
