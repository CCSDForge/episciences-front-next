import React from 'react';
import Link from 'next/link';
import { IArticle, IArticleFunding } from '@/types/article';
import { IVolume } from '@/types/volume';
import { formatDate } from '@/utils/date';
import { VOLUME_TYPE } from '@/utils/volume';
import { PATHS } from '@/config/paths';
import { Translations, t } from '@/utils/server-i18n';
import { getLicenseLabelInfo } from '@/utils/article';
import { ExternalLinkBlackIcon, DownloadBlackIcon } from '@/components/icons';
import CiteDropdown from './CiteDropdown';
import MetadataDropdown from './MetadataDropdown';
import ShareDropdown from './ShareDropdown';
import SidebarCollapsibleWrapper from './SidebarCollapsibleWrapper';
import RecommendedArticlesSection from './RecommendedArticlesSection';
import { IRecommendedArticle } from '@/services/recommendedArticles';
import DownloadArticleButton from '@/components/DownloadArticleButton/DownloadArticleButton';

import './ArticleDetailsSidebar.scss';
import { getFileLinkLabel } from '@/utils/link-label';
import NewWindowNotice from '@/components/NewWindowNotice/NewWindowNotice';

/** Stable key for a funding entry (entries are deduplicated upstream). */
function getFundingKey(funding: IArticleFunding): string {
  return [
    funding.funder?.name,
    funding.award?.number,
    funding.award?.title,
    funding.award?.uri,
    funding.statement,
  ]
    .map(part => part ?? '')
    .join('|');
}

interface ArticleDetailsSidebarServerProps {
  readonly article: IArticle;
  readonly relatedVolume?: IVolume | null;
  readonly metadataCSL?: string | null;
  readonly metadataBibTeX?: string | null;
  readonly metrics?: React.JSX.Element;
  readonly recommendedArticles?: IRecommendedArticle[];
  readonly translations: Translations;
  readonly language?: string;
  readonly rvcode?: string;
}

export default function ArticleDetailsSidebarServer({
  article,
  relatedVolume,
  metadataCSL,
  metadataBibTeX,
  metrics,
  recommendedArticles,
  translations,
  language = 'en',
  rvcode = '',
}: ArticleDetailsSidebarServerProps): React.JSX.Element {
  /**
   * Get localized path for server-side rendering
   */
  const getLocalizedPath = (path: string): string => {
    // Remove leading slash if present
    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    // Add language prefix
    return `/${language}/${cleanPath}`;
  };

  /**
   * Get multilingual title with language fallback for server-side rendering
   * Priority: current language > english > first available language
   */
  const getMultilingualTitle = (titles: Record<string, string> | undefined): string => {
    if (!titles || typeof titles !== 'object') return '';

    // Try current language
    if (language && titles[language]) {
      return titles[language];
    }

    // Fallback to English
    if (titles['en']) {
      return titles['en'];
    }

    // Fallback to first available language
    const availableLanguages = Object.keys(titles);
    if (availableLanguages.length > 0) {
      return titles[availableLanguages[0]];
    }

    return '';
  };

  const renderRelatedVolume = (relatedVolume?: IVolume | null): React.JSX.Element | null => {
    if (!relatedVolume) return null;

    let text = '';

    if (relatedVolume?.types && relatedVolume.types.length > 0) {
      if (relatedVolume.types.includes(VOLUME_TYPE.PROCEEDINGS)) {
        text += t('common.volumeCard.proceeding', translations);
      }

      if (relatedVolume.types.includes(VOLUME_TYPE.SPECIAL_ISSUE)) {
        text += t('common.volumeCard.specialIssue', translations);
      }
    } else {
      text += t('common.volumeCard.volume', translations);
    }

    const volumeTitle = getMultilingualTitle(relatedVolume.title);

    return (
      <>
        <Link
          href={getLocalizedPath(`${PATHS.volumes}/${relatedVolume.id}`)}
          className="articleDetailsSidebar-volumeDetails-number"
        >
          {text} {relatedVolume.num}
        </Link>
        {volumeTitle && (
          <div className="articleDetailsSidebar-volumeDetails-title">{volumeTitle}</div>
        )}
      </>
    );
  };

  const renderRelatedSection = (): React.JSX.Element | null => {
    if (!article?.section) return null;

    const sectionTitle = getMultilingualTitle(article.section.title);

    if (!sectionTitle) return null;

    return (
      <Link
        href={getLocalizedPath(`sections/${article.section.id}`)}
        className="articleDetailsSidebar-volumeDetails-section"
      >
        {sectionTitle}
      </Link>
    );
  };

  const renderLicenseContent = (): React.JSX.Element | null => {
    if (!article?.license) return null;

    const info = getLicenseLabelInfo(article.license);
    let label = article.licenseName || article.license;
    if (info) {
      let obj: any = translations;
      for (const k of info.parent.split('.')) {
        obj = obj?.[k];
      }
      if (obj && info.key in obj) {
        label = obj[info.key];
      }
    }
    const isLink = article.license.startsWith('http');

    return (
      <div className="articleDetailsSidebar-license">
        <div className="articleDetailsSidebar-license-label">
          {t('pages.articleDetails.license', translations)}
        </div>
        {isLink ? (
          <a
            href={article.license}
            className="articleDetailsSidebar-license-content articleDetailsSidebar-license-content-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            {label}
            <NewWindowNotice label={t('components.header.newWindow', translations)} />
          </a>
        ) : (
          <div className="articleDetailsSidebar-license-content">{label}</div>
        )}
      </div>
    );
  };

  const renderPublicationDetails = (): React.JSX.Element => {
    return (
      <>
        {article?.submissionDate && (
          <div className="articleDetailsSidebar-publicationDetails-content-row">
            <div>
              {article.isImported
                ? t('pages.articleDetails.publicationDetails.importedOn', translations)
                : t('pages.articleDetails.publicationDetails.submittedOn', translations)}
            </div>
            <div>{formatDate(article.submissionDate, 'en')}</div>
          </div>
        )}
        {article?.acceptanceDate && !article.isImported && (
          <div className="articleDetailsSidebar-publicationDetails-content-row">
            <div>{t('pages.articleDetails.publicationDetails.acceptedOn', translations)}</div>
            <div>{formatDate(article.acceptanceDate, 'en')}</div>
          </div>
        )}
        {article?.publicationDate && (
          <div className="articleDetailsSidebar-publicationDetails-content-row articleDetailsSidebar-publicationDetails-content-row-publicationDate">
            <div>{t('pages.articleDetails.publicationDetails.publishedOn', translations)}</div>
            <div className="articleDetailsSidebar-publicationDetails-content-row-publicationDate-value">
              {formatDate(article.publicationDate, 'en')}
            </div>
          </div>
        )}
        {article?.modificationDate && (
          <div className="articleDetailsSidebar-publicationDetails-content-row">
            <div>{t('pages.articleDetails.publicationDetails.lastModifiedOn', translations)}</div>
            <div>{formatDate(article.modificationDate, 'en')}</div>
          </div>
        )}
      </>
    );
  };

  /** Award line: title with its acronym, or whichever of the two is known. */
  const getAwardLabel = (funding: IArticleFunding): string | undefined => {
    const { title, acronym } = funding.award ?? {};
    if (title && acronym && title !== acronym) return `${title} (${acronym})`;
    return title ?? acronym;
  };

  const renderExternalLink = (href: string, label: string): React.JSX.Element => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="articleDetailsSidebar-funding-item-link"
    >
      {label}
      <NewWindowNotice label={t('components.header.newWindow', translations)} />
    </a>
  );

  /**
   * Funder, funding stream, award title/acronym and award number (linked to the award URI).
   * The free-text statement is shown alone when no funder is known.
   * The funder name is used as is: ERC grants carry "European Research Council".
   */
  const renderFundingDetails = (funding: IArticleFunding): React.JSX.Element => {
    const funderName = funding.funder?.name;
    if (!funderName && !funding.award && funding.statement) {
      return (
        <div className="articleDetailsSidebar-funding-item-statement">{funding.statement}</div>
      );
    }

    const awardLabel = getAwardLabel(funding);
    const awardNumber = funding.award?.number;
    const awardUri = funding.award?.uri;
    // Link the award number when present, otherwise the award label
    const linkLabel = awardUri && !awardNumber && awardLabel ? awardLabel : undefined;

    return (
      <>
        {funderName && (
          <div className="articleDetailsSidebar-funding-item-funder">{funderName}</div>
        )}
        {funding.fundingStream && (
          <div className="articleDetailsSidebar-funding-item-stream">{funding.fundingStream}</div>
        )}
        {awardLabel && (
          <div className="articleDetailsSidebar-funding-item-award">
            {linkLabel && awardUri ? renderExternalLink(awardUri, linkLabel) : awardLabel}
          </div>
        )}
        {awardNumber && (
          <div className="articleDetailsSidebar-funding-item-number">
            {awardUri ? renderExternalLink(awardUri, `#${awardNumber}`) : `#${awardNumber}`}
          </div>
        )}
        {!funderName && funding.statement && (
          <div className="articleDetailsSidebar-funding-item-statement">{funding.statement}</div>
        )}
      </>
    );
  };

  const renderFunding = (): React.JSX.Element | null => {
    if (!article?.fundings || article.fundings.length === 0) {
      return null;
    }

    return (
      <SidebarCollapsibleWrapper
        title={t('pages.articleDetails.funding', translations)}
        initialOpen={true}
        className="articleDetailsSidebar-funding"
      >
        <ul className="articleDetailsSidebar-funding-list">
          {article.fundings.map(funding => (
            <li key={getFundingKey(funding)} className="articleDetailsSidebar-funding-item">
              {renderFundingDetails(funding)}
            </li>
          ))}
        </ul>
      </SidebarCollapsibleWrapper>
    );
  };

  const renderMetrics = (): React.JSX.Element | null => {
    if (!article?.metrics || (article.metrics.views === 0 && article.metrics.downloads === 0)) {
      return null;
    }

    return (
      <div className="articleDetailsSidebar-metrics">
        <div className="articleDetailsSidebar-metrics-title">
          {t('pages.articleDetails.metrics.title', translations)}
        </div>
        <div className="articleDetailsSidebar-metrics-data">
          <div className="articleDetailsSidebar-metrics-data-item">
            <div className="articleDetailsSidebar-metrics-data-item-number">
              {article.metrics.views}
            </div>
            <div className="articleDetailsSidebar-metrics-data-item-label">
              {t('pages.articleDetails.metrics.views', translations)}
            </div>
          </div>
          <div className="articleDetailsSidebar-metrics-data-divider"></div>
          <div className="articleDetailsSidebar-metrics-data-item">
            <div className="articleDetailsSidebar-metrics-data-item-number">
              {article.metrics.downloads}
            </div>
            <div className="articleDetailsSidebar-metrics-data-item-label">
              {t('pages.articleDetails.metrics.downloads', translations)}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="articleDetailsSidebar">
      <div className="articleDetailsSidebar-links">
        {article?.pdfLink && (
          <DownloadArticleButton
            downloadHref={getLocalizedPath(`${PATHS.articles}/${article.id}/download`)}
            ariaLabel={getFileLinkLabel(
              t('pages.articleDetails.actions.download', translations),
              article.title,
              t('components.header.newWindow', translations)
            )}
          >
            <div className="articleDetailsSidebar-links-link">
              <DownloadBlackIcon size={14} className="articleDetailsSidebar-links-link-icon" />
              <div className="articleDetailsSidebar-links-link-text">
                {t('pages.articleDetails.actions.download', translations)}
              </div>
            </div>
          </DownloadArticleButton>
        )}
        {article?.docLink && (
          <a
            href={article.docLink}
            target="_blank"
            rel="noopener noreferrer"
            className="articleDetailsSidebar-links-link"
          >
            <ExternalLinkBlackIcon size={14} className="articleDetailsSidebar-links-link-icon" />
            <div className="articleDetailsSidebar-links-link-text">
              {t('pages.articleDetails.actions.openOn', translations, {
                repositoryName: article.repositoryName,
              })}{' '}
              {article.repositoryName}
            </div>
            <NewWindowNotice label={t('components.header.newWindow', translations)} />
          </a>
        )}

        <CiteDropdown
          metadataCSL={metadataCSL}
          metadataBibTeX={metadataBibTeX}
          label={t('pages.articleDetails.actions.cite', translations)}
        />
        <MetadataDropdown
          articleId={article.id.toString()}
          label={t('pages.articleDetails.actions.metadata', translations)}
        />
        <ShareDropdown label={t('pages.articleDetails.actions.share.text', translations)} />
      </div>

      <SidebarCollapsibleWrapper
        title={t('pages.articleDetails.publicationDetails.title', translations)}
        initialOpen={true}
        className="articleDetailsSidebar-publicationDetails"
      >
        {renderPublicationDetails()}
      </SidebarCollapsibleWrapper>

      <div className="articleDetailsSidebar-volumeDetails">
        {renderRelatedVolume(relatedVolume)}
        {renderRelatedSection()}
      </div>

      {article?.doi && article.doi.trim() !== '' && (
        <div className="articleDetailsSidebar-doi">
          <div className="articleDetailsSidebar-doi-label">{t('common.doi', translations)}</div>
          <a
            href={`https://doi.org/${article.doi}`}
            className="articleDetailsSidebar-doi-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            {article.doi}
            <NewWindowNotice label={t('components.header.newWindow', translations)} />
          </a>
        </div>
      )}

      {renderLicenseContent()}

      {renderFunding()}
      {renderMetrics()}
      <RecommendedArticlesSection
        articles={recommendedArticles}
        title={t('pages.articleDetails.recommendedArticles', translations)}
        seeMoreLabel={t('common.seeMore', translations)}
        language={language}
      />
    </div>
  );
}
