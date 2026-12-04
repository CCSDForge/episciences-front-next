'use client';

import { Suspense, useCallback, useState } from 'react';
import { TFunction } from 'i18next';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { AvailableLanguage } from '@/utils/i18n';
import { IArticle } from '@/types/article';
import VolumeArticleCard from '@/components/Cards/VolumeArticleCard/VolumeArticleCard';
import Pagination from '@/components/Pagination/Pagination';
import LiveRegion from '@/components/LiveRegion/LiveRegion';
import ToggleAllAbstractsButton from '@/components/ToggleAllAbstractsButton/ToggleAllAbstractsButton';
import { useAbstractsToggle } from '@/hooks/useAbstractsToggle';
import { ARTICLES_PER_PAGE } from '@/utils/pagination';
import './PaginatedArticleList.scss';

interface IArticleCardsProps {
  readonly articles: IArticle[];
  readonly language: AvailableLanguage;
  /** Journal code, needed to fetch citation exports for the "Cite" action. */
  readonly rvcode?: string;
  readonly t: TFunction<'translation', undefined>;
  readonly className: string;
  readonly itemsPerPage?: number;
}

/** Abstract state shared by every page of the list, owned above the Suspense boundary. */
interface IAbstractsProps {
  readonly isAbstractOpened: (articleId?: number) => boolean;
  readonly onToggleAbstract: (articleId?: number) => void;
}

type IListProps = IArticleCardsProps & IAbstractsProps;

function ArticleCards({
  articles,
  language,
  rvcode,
  t,
  className,
  isAbstractOpened,
  onToggleAbstract,
}: Omit<IListProps, 'itemsPerPage'>): React.JSX.Element {
  return (
    <div className={className}>
      {articles.map(article => (
        <VolumeArticleCard
          key={article.id}
          language={language}
          rvcode={rvcode}
          t={t}
          article={article}
          openedAbstract={isAbstractOpened(article.id)}
          onToggleAbstract={onToggleAbstract}
        />
      ))}
    </div>
  );
}

/** URL of a list page (1-based); page 1 is the bare URL, which is also the canonical one. */
function buildPageHref(pathname: string, search: string, page: number): string {
  const params = new URLSearchParams(search);
  if (page > 1) {
    params.set('page', page.toString());
  } else {
    params.delete('page');
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

const noop = (): void => {};

/**
 * First page rendered without `useSearchParams`. Used as the Suspense fallback so the
 * prerendered (ISR) HTML contains the first articles and real pagination links, which work
 * even before hydration, instead of a loader.
 */
function ArticleCardsFirstPage({
  articles,
  itemsPerPage = ARTICLES_PER_PAGE,
  ...rest
}: IListProps): React.JSX.Element {
  const pathname = usePathname() ?? '';
  return (
    <>
      <ArticleCards articles={articles.slice(0, itemsPerPage)} {...rest} />
      <Pagination
        currentPage={1}
        itemsPerPage={itemsPerPage}
        totalItems={articles.length}
        onPageChange={noop}
        hrefBuilder={page => buildPageHref(pathname, '', page)}
      />
    </>
  );
}

function UrlPaginatedArticleList({
  articles,
  language,
  rvcode,
  t,
  className,
  itemsPerPage = ARTICLES_PER_PAGE,
  isAbstractOpened,
  onToggleAbstract,
}: IListProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [announcement, setAnnouncement] = useState('');

  const totalPages = Math.max(1, Math.ceil(articles.length / itemsPerPage));
  // Only a plain decimal is a page number: `parseInt` would read `2abc` as 2.
  const pageParam = searchParams?.get('page') ?? '';
  const parsedPage = /^\d+$/.test(pageParam) ? Number(pageParam) : 1;
  const currentPage = Math.min(Math.max(1, parsedPage), totalPages);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const pageArticles = articles.slice(startIndex, startIndex + itemsPerPage);

  const pageHref = useCallback(
    (page: number): string => buildPageHref(pathname ?? '', searchParams?.toString() ?? '', page),
    [pathname, searchParams]
  );

  const handlePageClick = useCallback(
    (selectedItem: { selected: number }): void => {
      const newPage = selectedItem.selected + 1;
      if (pathname) {
        router.push(pageHref(newPage), { scroll: false });
      }
      setAnnouncement(t('common.pagination.pageLoaded', { page: newPage }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pathname, router, pageHref, t]
  );

  return (
    <>
      <LiveRegion message={announcement} />
      <ArticleCards
        articles={pageArticles}
        language={language}
        rvcode={rvcode}
        t={t}
        className={className}
        isAbstractOpened={isAbstractOpened}
        onToggleAbstract={onToggleAbstract}
      />
      <Pagination
        currentPage={currentPage}
        itemsPerPage={itemsPerPage}
        totalItems={articles.length}
        onPageChange={handlePageClick}
        hrefBuilder={pageHref}
      />
    </>
  );
}

/**
 * Client-side paginated list of article cards. The full list is already fetched
 * server-side, so pages are slices of it; the current page lives in `?page=`.
 * The Suspense boundary required by `useSearchParams` is owned here so callers
 * don't need to know how the page state is stored.
 */
export default function PaginatedArticleList(props: IArticleCardsProps): React.JSX.Element {
  const { allOpened, isOpened, toggle, toggleAll, announcement } = useAbstractsToggle(props.t);
  const hasAbstracts = props.articles.some(article => Boolean(article.abstract));
  const listProps: IListProps = {
    ...props,
    isAbstractOpened: isOpened,
    onToggleAbstract: toggle,
  };

  return (
    <>
      {hasAbstracts && (
        <div className="paginatedArticleList-toolbar">
          <LiveRegion message={announcement} />
          <ToggleAllAbstractsButton
            allOpened={allOpened}
            onToggle={toggleAll}
            t={props.t}
            className="paginatedArticleList-toolbar-abstracts"
          />
        </div>
      )}
      <Suspense fallback={<ArticleCardsFirstPage {...listProps} />}>
        <UrlPaginatedArticleList {...listProps} />
      </Suspense>
    </>
  );
}
