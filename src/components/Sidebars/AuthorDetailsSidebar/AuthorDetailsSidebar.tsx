'use client';

import { Link } from '@/components/Link/Link';
import { TFunction } from 'i18next';
import MathJax from '@/components/MathJax/MathJax';
import { CloseBlackIcon, CaretRightGreyIcon } from '@/components/icons';

import './AuthorDetailsSidebar.scss';
import { PATHS } from '@/config/paths';
import { IAuthor } from '@/types/author';
import { useFetchAuthorArticlesQuery } from '@/store/features/author/author.query';
import { formatDate } from '@/utils/date';
import { AvailableLanguage } from '@/utils/i18n';
import { DOI_URL } from '@/config/external-urls';

export interface IAuthorDetailsSidebarProps {
  readonly language: AvailableLanguage;
  readonly t: TFunction<'translation', undefined>;
  readonly rvcode?: string;
  readonly expandedAuthor?: IAuthor;
  readonly onCloseDetailsCallback: () => void;
}

export default function AuthorDetailsSidebar({
  language,
  t,
  rvcode,
  expandedAuthor,
  onCloseDetailsCallback,
}: IAuthorDetailsSidebarProps): React.JSX.Element {
  const { data: articles } = useFetchAuthorArticlesQuery(
    { rvcode: rvcode!, fullname: expandedAuthor?.name! },
    { skip: !rvcode }
  );

  return (
    <div className="authorDetailsSidebar">
      <button
        type="button"
        className="authorDetailsSidebar-close"
        aria-label={t('pages.authors.closeDetails')}
        onClick={onCloseDetailsCallback}
      >
        <CloseBlackIcon size={24} />
      </button>
      <div className="authorDetailsSidebar-content">
        <div className="authorDetailsSidebar-content-name">{expandedAuthor?.name}</div>
        {articles?.data.map(article => (
          <div key={article.id} className="authorDetailsSidebar-content-article">
            <div className="authorDetailsSidebar-content-article-title">
              <MathJax dynamic>{article.title}</MathJax>
            </div>
            <div className="authorDetailsSidebar-content-article-publicationDate">{`${t('common.publishedOn')} ${formatDate(article.publicationDate, language)}`}</div>
            {article.doi && (
              <div className="authorDetailsSidebar-content-article-doi">
                <div className="authorDetailsSidebar-content-article-doi-text">
                  {t('common.doi')} :
                </div>
                <Link
                  href={`${DOI_URL}/${article.doi}`}
                  className="authorDetailsSidebar-content-article-doi-link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {article.doi}
                </Link>
              </div>
            )}
            <Link href={`${PATHS.articles}/${article.id}`}>
              <div className="authorDetailsSidebar-content-article-seeMore">
                <div className="authorDetailsSidebar-content-article-seeMore-text">
                  {t('common.seeMore')}
                </div>
                <CaretRightGreyIcon
                  size={16}
                  className="authorDetailsSidebar-content-article-seeMore-icon"
                />
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
