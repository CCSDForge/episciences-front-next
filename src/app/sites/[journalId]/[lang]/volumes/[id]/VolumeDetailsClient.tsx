'use client';

import { useState, useCallback, useMemo } from 'react';
import { useIsHydrated } from '@/hooks/useIsHydrated';
import dynamic from 'next/dynamic';
import { AvailableLanguage } from '@/utils/i18n';
import { truncate } from '@/utils/string';
import { getLocalizedContent } from '@/utils/content-fallback';
import { useTranslation } from 'react-i18next';
import { isMobileOnly } from 'react-device-detect';
import MarkdownRenderer from '@/components/MarkdownRenderer/MarkdownRenderer';
import { useRouter } from 'next/navigation';
import { Link } from '@/components/Link/Link';
import { useAppSelector } from '@/hooks/store';
import { FetchedArticle } from '@/utils/article';
import { useFetchVolumesQuery } from '@/store/features/volume/volume.query';
import { IArticle } from '@/types/article';
import { IVolume, IVolumeMetadata } from '@/types/volume';
import { formatDate } from '@/utils/date';
import { VOLUME_TYPE } from '@/utils/volume';
import Breadcrumb from '@/components/Breadcrumb/Breadcrumb';
import Loader from '@/components/Loader/Loader';
import PaginatedArticleList from '@/components/PaginatedArticleList/PaginatedArticleList';
import VolumeDetailsSidebar from '@/components/Sidebars/VolumeDetailsSidebar/VolumeDetailsSidebar';
import PageTitle from '@/components/PageTitle/PageTitle';
import CommitteeMembers from '@/components/CommitteeMembers/CommitteeMembers';
import { handleKeyboardClick } from '@/utils/keyboard';
import {
  DownloadBlackIcon,
  CaretUpGreyIcon,
  CaretDownGreyIcon,
  CaretUpGreyLightIcon,
  CaretDownGreyLightIcon,
} from '@/components/icons';
import './VolumeDetails.scss';
import { DOI_URL } from '@/config/external-urls';
import { getFileLinkLabel } from '@/utils/link-label';

// Lazy load mobile modal
const VolumeDetailsMobileModal = dynamic(
  () => import('@/components/Modals/VolumeDetailsMobileModal/VolumeDetailsMobileModal'),
  { ssr: false, loading: () => null }
);

interface VolumeDetailsClientProps {
  readonly initialVolume: IVolume | null;
  readonly initialArticles?: FetchedArticle[];
  readonly lang?: string;
  readonly journalId?: string;
  readonly breadcrumbLabels?: {
    home: string;
    content: string;
    volumes: string;
    volumeDetails: string;
  };
}

const MAX_MOBILE_DESCRIPTION_LENGTH = 200;
const RELATED_VOLUMES = 20;
// Stable default: a fresh `[]` on every render would defeat the `validArticles` memo.
const NO_ARTICLES: FetchedArticle[] = [];

export default function VolumeDetailsClient({
  initialVolume,
  initialArticles = NO_ARTICLES,
  lang,
  journalId,
  breadcrumbLabels,
}: VolumeDetailsClientProps): React.JSX.Element {
  const { t } = useTranslation();
  const router = useRouter();
  const isMounted = useIsHydrated();

  const reduxLanguage = useAppSelector(state => state.i18nReducer.language);
  const language = (lang as AvailableLanguage) || reduxLanguage;
  const reduxRvcode = useAppSelector(state => state.journalReducer.currentJournal?.code);
  const currentJournal = useAppSelector(state => state.journalReducer.currentJournal);

  const rvcode = reduxRvcode || journalId;

  const [volume] = useState(initialVolume);
  // The server component owns the article list — used directly rather than mirrored in state.
  const articles: FetchedArticle[] = initialArticles;
  const validArticles = useMemo(
    () => articles.filter((article): article is IArticle => Boolean(article)),
    [articles]
  );
  const [showFullMobileDescription, setShowFullMobileDescription] = useState(false);
  const [openedRelatedVolumesMobileModal, setOpenedRelatedVolumesMobileModal] = useState(false);

  // Vérifier si on est en mode statique
  const isStaticBuild = process.env.NEXT_PUBLIC_STATIC_BUILD === 'true';

  const reorderRelatedVolumes = useCallback(
    (volumesToBeOrdered: IVolume[]): IVolume[] => {
      if (!volume || !volumesToBeOrdered?.length) return volumesToBeOrdered;

      const currentVolumeIndex = volumesToBeOrdered.findIndex(v => v.id === volume.id);
      if (currentVolumeIndex > -1) {
        const newVolumes = [...volumesToBeOrdered];
        const [currentVolume] = newVolumes.splice(currentVolumeIndex, 1);
        newVolumes.unshift(currentVolume);
        return newVolumes;
      }

      return volumesToBeOrdered;
    },
    [volume]
  );

  // Utiliser useFetchVolumesQuery uniquement en mode développement
  const { data: relatedVolumes, isFetching: isFetchingRelatedVolumes } = useFetchVolumesQuery(
    {
      rvcode: rvcode!,
      language: language,
      page: 1,
      itemsPerPage: RELATED_VOLUMES,
      types: volume?.types,
    },
    {
      skip: !rvcode || !volume?.types || isStaticBuild,
    }
  );

  // Volumes liés : dérivés pendant le rendu plutôt que dans un effet.
  // En mode statique, aucun appel API n'est fait : seul le volume courant est affiché.
  const relatedVolumesData = useMemo<IVolume[]>(() => {
    if (isStaticBuild) {
      return volume ? [volume] : [];
    }
    return relatedVolumes?.data ? reorderRelatedVolumes(relatedVolumes.data) : [];
  }, [relatedVolumes, volume, isStaticBuild, reorderRelatedVolumes]);

  const renderVolumeType = (): React.JSX.Element => {
    if (volume?.types?.length) {
      if (volume.types.includes(VOLUME_TYPE.PROCEEDINGS)) {
        return (
          <h1 className="volumeDetails-id-text">
            {t('pages.volumeDetails.titleProceeding')}
            {volume?.num ? ` ${volume.num}` : ''}
          </h1>
        );
      }

      if (volume.types.includes(VOLUME_TYPE.SPECIAL_ISSUE)) {
        return (
          <h1 className="volumeDetails-id-text">
            {t('pages.volumeDetails.titleSpecialIssue')}
            {volume?.num ? ` ${volume.num}` : ''}
          </h1>
        );
      }
    }

    return (
      <h1 className="volumeDetails-id-text">
        {t('pages.volumeDetails.title')}
        {volume?.num ? ` ${volume.num}` : ''}
      </h1>
    );
  };

  const renderVolumeMobileRelatedVolumes = (): React.JSX.Element | null => {
    if (!isMounted || !isMobileOnly) return null;

    const caretIcon = openedRelatedVolumesMobileModal ? (
      <CaretUpGreyIcon size={16} className="volumeDetails-id-mobileRelatedList-icon" />
    ) : (
      <CaretDownGreyIcon size={16} className="volumeDetails-id-mobileRelatedList-icon" />
    );

    if (volume?.types?.length) {
      if (volume.types.includes(VOLUME_TYPE.PROCEEDINGS)) {
        return (
          <div
            className="volumeDetails-id-mobileRelatedList"
            role="button"
            tabIndex={0}
            aria-haspopup="dialog"
            aria-expanded={openedRelatedVolumesMobileModal}
            onClick={(): void => setOpenedRelatedVolumesMobileModal(true)}
            onKeyDown={e => handleKeyboardClick(e, () => setOpenedRelatedVolumesMobileModal(true))}
          >
            <div>{t('pages.volumeDetails.relatedVolumes.proceedings')}</div>
            {caretIcon}
          </div>
        );
      }

      if (volume.types.includes(VOLUME_TYPE.SPECIAL_ISSUE)) {
        return (
          <div
            className="volumeDetails-id-mobileRelatedList"
            role="button"
            tabIndex={0}
            aria-haspopup="dialog"
            aria-expanded={openedRelatedVolumesMobileModal}
            onClick={(): void => setOpenedRelatedVolumesMobileModal(true)}
            onKeyDown={e => handleKeyboardClick(e, () => setOpenedRelatedVolumesMobileModal(true))}
          >
            <div>{t('pages.volumeDetails.relatedVolumes.specialIssues')}</div>
            {caretIcon}
          </div>
        );
      }
    }

    return (
      <div
        className="volumeDetails-id-mobileRelatedList"
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-expanded={openedRelatedVolumesMobileModal}
        onClick={(): void => setOpenedRelatedVolumesMobileModal(true)}
        onKeyDown={e => handleKeyboardClick(e, () => setOpenedRelatedVolumesMobileModal(true))}
      >
        <div>{t('pages.volumeDetails.relatedVolumes.volumes')}</div>
        {caretIcon}
      </div>
    );
  };

  const renderVolumeTitle = (isMobile: boolean): React.JSX.Element => {
    const className = isMobile
      ? 'volumeDetails-content-results-content-title volumeDetails-content-results-content-title-mobile'
      : 'volumeDetails-content-results-content-title';

    if (
      volume?.types?.length &&
      volume.types.includes(VOLUME_TYPE.PROCEEDINGS) &&
      volume.settingsProceeding?.length
    ) {
      const conferenceName = volume.settingsProceeding.find(
        setting => setting.setting === 'conference_name'
      );

      if (conferenceName?.value) {
        return (
          <div className={className}>
            {volume?.title
              ? `${getLocalizedContent(volume.title, language).value || ''} (${conferenceName.value})`
              : ''}
          </div>
        );
      }
    }

    return (
      <div className={className}>
        {volume?.title ? getLocalizedContent(volume.title, language).value || '' : ''}
      </div>
    );
  };

  const renderVolumeCommittee = (isMobile: boolean): React.JSX.Element | null => {
    const className = isMobile
      ? 'volumeDetails-content-results-content-committee volumeDetails-content-results-content-committee-mobile'
      : 'volumeDetails-content-results-content-committee';

    if (volume?.committee && volume.committee.length > 0) {
      return (
        <p className={className}>
          {!volume?.types?.includes(VOLUME_TYPE.PROCEEDINGS) && (
            <>
              <span className="volumeDetails-content-results-content-committee-note">
                {t('common.volumeCommitteeLabel')}
              </span>{' '}
            </>
          )}
          <CommitteeMembers members={volume.committee} t={t} />
        </p>
      );
    }

    return null;
  };

  const renderVolumeDescription = (): React.JSX.Element => {
    const descriptionText = volume?.description
      ? getLocalizedContent(volume.description, language).value
      : null;

    if (descriptionText) {
      if (isMounted && isMobileOnly) {
        const isTruncated = descriptionText.length > MAX_MOBILE_DESCRIPTION_LENGTH;

        return (
          <div className="volumeDetails-content-results-content-description">
            <MarkdownRenderer>
              {showFullMobileDescription
                ? descriptionText
                : truncate(descriptionText, MAX_MOBILE_DESCRIPTION_LENGTH)}
            </MarkdownRenderer>
            {isTruncated && (
              <div
                role="button"
                tabIndex={0}
                aria-expanded={showFullMobileDescription}
                onClick={(): void => setShowFullMobileDescription(!showFullMobileDescription)}
                onKeyDown={e =>
                  handleKeyboardClick(e, () =>
                    setShowFullMobileDescription(!showFullMobileDescription)
                  )
                }
                className="volumeDetails-content-results-content-description-toggleMobile"
              >
                {showFullMobileDescription ? t('common.seeLess') : t('common.seeMore')}
                {showFullMobileDescription ? (
                  <CaretUpGreyLightIcon size={16} />
                ) : (
                  <CaretDownGreyLightIcon size={16} />
                )}
              </div>
            )}
          </div>
        );
      }

      return (
        <div className="volumeDetails-content-results-content-description">
          <MarkdownRenderer>{descriptionText}</MarkdownRenderer>
        </div>
      );
    }

    return <div className="volumeDetails-content-results-content-description">{''}</div>;
  };

  const renderProceedingTheme = (): string | null => {
    if (!volume?.settingsProceeding) return null;
    const proceedingTheme = volume.settingsProceeding.find(
      setting => setting.setting === 'conference_theme'
    );
    return proceedingTheme?.value
      ? `${t('pages.volumeDetails.proceedingSettings.theme')} : ${proceedingTheme.value}`
      : null;
  };

  const renderProceedingDOI = (): string | null => {
    if (!volume?.settingsProceeding) return null;
    const proceedingDOI = volume.settingsProceeding.find(
      setting => setting.setting === 'conference_proceedings_doi'
    );
    return proceedingDOI?.value ?? null;
  };

  const renderProceedingLocation = (): string | null => {
    if (!volume?.settingsProceeding) return null;
    const conferenceLocation = volume.settingsProceeding.find(
      setting => setting.setting === 'conference_location'
    );
    return conferenceLocation?.value ?? null;
  };

  const renderProceedingDates = (): string | null => {
    if (!volume?.settingsProceeding) return null;
    const conferenceStart = volume.settingsProceeding.find(
      setting => setting.setting === 'conference_start'
    );
    const conferenceEnd = volume.settingsProceeding.find(
      setting => setting.setting === 'conference_end'
    );
    return conferenceStart?.value && conferenceEnd?.value
      ? `${formatDate(conferenceStart.value, language)} - ${formatDate(conferenceEnd.value, language)}`
      : null;
  };

  const getEdito = (): IVolumeMetadata | null => {
    if (!volume?.metadatas?.length) return null;

    const edito = volume.metadatas.find(
      metadata =>
        metadata.title?.[language]?.replace(/[\u0300-\u036f]/g, '').toLowerCase() === 'edito'
    );

    return edito || null;
  };

  if (!volume) return <div>Volume not found</div>;

  const breadcrumbItems = [
    {
      path: '/',
      label: breadcrumbLabels
        ? `${breadcrumbLabels.home} > ${breadcrumbLabels.content} >`
        : `${t('pages.home.title')} > ${t('common.content')} >`,
    },
    {
      path: '/volumes',
      label: breadcrumbLabels ? `${breadcrumbLabels.volumes} >` : `${t('pages.volumes.title')} >`,
    },
  ];

  const volumeNumSuffix = volume?.num ? ` ${volume.num}` : '';
  const volumeDetailsTitle = `${breadcrumbLabels?.volumeDetails || t('pages.volumeDetails.title')}${volumeNumSuffix}`;

  return (
    <main className="volumeDetails">
      <PageTitle title={volumeDetailsTitle} />

      <Breadcrumb parents={breadcrumbItems} crumbLabel={volumeDetailsTitle} lang={lang} />

      {openedRelatedVolumesMobileModal && (
        <VolumeDetailsMobileModal
          t={t}
          volume={volume}
          language={language}
          relatedVolumes={relatedVolumesData}
          onCloseCallback={(): void => setOpenedRelatedVolumesMobileModal(false)}
          onSelectRelatedVolumeCallback={(id: number): void => {
            router.push(`/volumes/${id}`);
          }}
        />
      )}

      {isFetchingRelatedVolumes ? (
        <Loader />
      ) : (
        <div className="volumeDetails-volume">
          <div className="volumeDetails-id">
            {renderVolumeType()}
            {renderVolumeMobileRelatedVolumes()}
          </div>
          <div className="volumeDetails-content">
            <div className="volumeDetails-content-year">{volume?.year}</div>
            <div className="volumeDetails-content-results">
              {renderVolumeTitle(true)}
              {renderVolumeCommittee(true)}
              <VolumeDetailsSidebar
                language={language}
                t={t}
                volume={volume}
                articles={validArticles}
                currentJournal={currentJournal}
                relatedVolumes={relatedVolumesData}
                journalId={journalId}
              />
              <div className="volumeDetails-content-results-content">
                {renderVolumeTitle(false)}
                {renderVolumeCommittee(false)}
                {volume?.types?.includes(VOLUME_TYPE.PROCEEDINGS) &&
                  volume.settingsProceeding?.length && (
                    <div className="volumeDetails-content-results-content-proceedingSettings">
                      <div className="volumeDetails-content-results-content-proceedingSettings-setting">
                        {renderProceedingTheme()}
                      </div>
                      {renderProceedingDOI() && (
                        <Link
                          href={`${DOI_URL}/${renderProceedingDOI()}`}
                          className="volumeDetails-content-results-content-proceedingSettings-setting volumeDetails-content-results-content-proceedingSettings-setting-doi"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {renderProceedingDOI()}
                        </Link>
                      )}
                      <div className="volumeDetails-content-results-content-proceedingSettings-setting">
                        {renderProceedingLocation()}
                      </div>
                      <div className="volumeDetails-content-results-content-proceedingSettings-setting">
                        {renderProceedingDates()}
                      </div>
                    </div>
                  )}
                {renderVolumeDescription()}
                <div className="volumeDetails-content-results-content-mobileCount">
                  {validArticles.length > 1
                    ? `${validArticles.length} ${t('common.articles')}`
                    : `${validArticles.length} ${t('common.article')}`}
                </div>
                {getEdito()?.content?.[language] && (
                  <div className="volumeDetails-content-results-content-edito">
                    <div className="volumeDetails-content-results-content-edito-title">
                      {getEdito()!.title![language]}
                    </div>
                    <div className="volumeDetails-content-results-content-edito-content">
                      {getEdito()!.content![language]}
                    </div>
                    <div className="volumeDetails-content-results-content-edito-anchor">
                      {getEdito()?.createdAt ? (
                        <div className="volumeDetails-content-results-content-edito-anchor-publicationDate">
                          {`${t('common.publishedOn')} ${formatDate(getEdito()!.createdAt!, language)}`}
                        </div>
                      ) : (
                        getEdito()?.updatedAt && (
                          <div className="volumeDetails-content-results-content-edito-anchor-publicationDate">
                            {`${t('common.publishedOn')} ${formatDate(getEdito()!.updatedAt!, language)}`}
                          </div>
                        )
                      )}
                      {getEdito()?.file && (
                        <div className="volumeDetails-content-results-content-edito-anchor-icons">
                          <a
                            href={`https://${journalId || currentJournal?.code}.episciences.org/public/volumes/${volume?.id}/${getEdito()!.file!}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={getFileLinkLabel(
                              t('pages.articleDetails.download.openPDF'),
                              getEdito()?.title?.[language],
                              t('components.header.newWindow')
                            )}
                          >
                            <div className="volumeDetails-content-results-content-edito-anchor-icons-download">
                              <DownloadBlackIcon
                                size={16}
                                className="volumeDetails-content-results-content-edito-anchor-icons-download-download-icon"
                              />
                              <div className="volumeDetails-content-results-content-edito-anchor-icons-download-text">
                                {t('common.pdf')}
                              </div>
                            </div>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                <PaginatedArticleList
                  articles={validArticles}
                  language={language}
                  rvcode={rvcode}
                  t={t}
                  className="volumeDetails-content-results-content-cards"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
