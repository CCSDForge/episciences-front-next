'use client';

import { memo, useState } from 'react';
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
import { handleKeyboardClick } from '@/utils/keyboard';
import ArticleCardActions from '@/components/ArticleCardActions/ArticleCardActions';

interface IVolumeArticleCardProps {
  readonly language: AvailableLanguage;
  readonly rvcode?: string;
  readonly t: TFunction<'translation', undefined>;
  readonly article: IArticle;
}

function VolumeArticleCard({
  language,
  rvcode,
  t,
  article,
}: IVolumeArticleCardProps): React.JSX.Element {
  const [openedAbstract, setOpenedAbstract] = useState(false);

  const articlePath = `/${PATHS.articles}/${article.id}`.replace(/\/\/+/g, '/');

  const toggleAbstract = (): void => setOpenedAbstract(prev => !prev);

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
          <div
            className={`volumeArticleCard-abstract-title ${!openedAbstract && 'volumeArticleCard-abstract-title-closed'}`}
            role="button"
            tabIndex={0}
            onClick={toggleAbstract}
            onKeyDown={e => handleKeyboardClick(e, toggleAbstract)}
            aria-expanded={openedAbstract}
          >
            <div className="volumeArticleCard-abstract-title-text">{t('common.abstract')}</div>
            {openedAbstract ? (
              <CaretUpBlackIcon size={14} className="volumeArticleCard-abstract-title-caret" />
            ) : (
              <CaretDownBlackIcon size={14} className="volumeArticleCard-abstract-title-caret" />
            )}
          </div>
          <div
            className={`volumeArticleCard-abstract-content ${openedAbstract && 'volumeArticleCard-abstract-content-opened'}`}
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
