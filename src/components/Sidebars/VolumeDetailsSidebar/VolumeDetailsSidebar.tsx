'use client';

import { Link } from '@/components/Link/Link';
import { TFunction } from 'i18next';
import Image from 'next/image';
import { DownloadBlackIcon } from '@/components/icons';

import { PATHS } from '@/config/paths';
import { IArticle } from '@/types/article';
import { IJournal } from '@/types/journal';
import { IVolume, IVolumeMetadata } from '@/types/volume';
import { AvailableLanguage } from '@/utils/i18n';
import { getLocalizedContent } from '@/utils/content-fallback';
import { VOLUME_TYPE, getVolumeLongLabel } from '@/utils/volume';
import { VOLUME_COVER_BLUR } from '@/utils/image-placeholders';
import './VolumeDetailsSidebar.scss';
import { getFileLinkLabel } from '@/utils/link-label';
import NewWindowNotice from '@/components/NewWindowNotice/NewWindowNotice';

interface IVolumeDetailsSidebarProps {
  readonly language: AvailableLanguage;
  readonly t: TFunction<'translation', undefined>;
  readonly volume?: IVolume;
  readonly articles?: IArticle[];
  readonly currentJournal?: IJournal;
  readonly relatedVolumes: IVolume[];
  readonly journalId?: string;
}

export default function VolumeDetailsSidebar({
  language,
  t,
  volume,
  articles = [],
  currentJournal,
  relatedVolumes,
  journalId,
}: IVolumeDetailsSidebarProps): React.JSX.Element {
  const NOT_RENDERED_SIDEBAR_METADATAS = new Set(['tile']);

  const displayJournalCode = (journalId || currentJournal?.code || '').toUpperCase();

  // Utiliser les articles fournis ou les récupérer depuis le volume
  const volumeArticles = articles.length > 0 ? articles : volume?.articles || [];

  const renderMetadatas = (): IVolumeMetadata[] => {
    if (!volume?.metadatas?.length) return [];

    return volume.metadatas.filter(
      metadata =>
        metadata.file &&
        metadata.title?.[language] &&
        !NOT_RENDERED_SIDEBAR_METADATAS.has(
          metadata.title[language].replace(/[\u0300-\u036f]/g, '').toLowerCase()
        )
    );
  };

  const renderVolumeTemplateSpecial = (): React.JSX.Element => {
    if (volume?.types?.length) {
      if (volume.types.includes(VOLUME_TYPE.PROCEEDINGS)) {
        return (
          <div className="volumeDetailsSidebar-template-volume">
            {t('common.volumeCard.proceeding')}
          </div>
        );
      } else if (volume.types.includes(VOLUME_TYPE.SPECIAL_ISSUE)) {
        return (
          <div className="volumeDetailsSidebar-template-volume">
            {t('common.volumeCard.specialIssue')}
          </div>
        );
      }
    }

    return (
      <div className="volumeDetailsSidebar-template-volume">{t('common.volumeCard.volume')}</div>
    );
  };

  const renderVolumeTemplateNumber = (): React.JSX.Element => {
    if (volume?.types?.includes(VOLUME_TYPE.PROCEEDINGS) && volume.settingsProceeding?.length) {
      const conferenceAcronym = volume!.settingsProceeding!.find(
        setting => setting.setting === 'conference_acronym'
      );
      const conferenceNumber = volume!.settingsProceeding!.find(
        setting => setting.setting === 'conference_number'
      );

      if (conferenceAcronym?.value && conferenceNumber?.value) {
        return (
          <div className="volumeDetailsSidebar-template-number volumeDetailsSidebar-template-number-conference">{`${conferenceAcronym.value} ${conferenceNumber.value}`}</div>
        );
      }
    }

    return <div className="volumeDetailsSidebar-template-number">{volume?.num}</div>;
  };

  const renderRelatedVolumesTitle = (): string => {
    if (volume?.types?.length) {
      if (volume.types.includes(VOLUME_TYPE.PROCEEDINGS)) {
        return t('pages.volumeDetails.relatedVolumes.proceedings');
      }

      if (volume.types.includes(VOLUME_TYPE.SPECIAL_ISSUE)) {
        return t('pages.volumeDetails.relatedVolumes.specialIssues');
      }
    }

    return t('pages.volumeDetails.relatedVolumes.volumes');
  };

  return (
    <div className="volumeDetailsSidebar">
      {volume?.tileImageURL ? (
        <Image
          className="volumeDetailsSidebar-tile"
          src={volume.tileImageURL}
          alt={`${t('common.volumeCard.volume')} ${volume.num} cover`}
          width={300}
          height={400}
          placeholder="blur"
          blurDataURL={VOLUME_COVER_BLUR}
        />
      ) : (
        <div className="volumeDetailsSidebar-template">
          <div className="volumeDetailsSidebar-template-code">{displayJournalCode}</div>
          {renderVolumeTemplateSpecial()}
          {renderVolumeTemplateNumber()}
          <div className="volumeDetailsSidebar-template-year">{volume?.year}</div>
        </div>
      )}
      <div className="volumeDetailsSidebar-count">
        {volumeArticles.length > 1
          ? `${volumeArticles.length} ${t('common.articles')}`
          : `${volumeArticles.length} ${t('common.article')}`}
      </div>
      <div className="volumeDetailsSidebar-actions">
        {volume && (
          <Link
            href={volume.downloadLink}
            target="_blank"
            rel="noopener noreferrer"
            className="volumeDetailsSidebar-actions-action"
            lang={language}
            aria-label={getFileLinkLabel(
              t('pages.volumeDetails.actions.downloadAll'),
              getVolumeLongLabel(volume, volume.title?.[language], t),
              t('components.header.newWindow')
            )}
          >
            <DownloadBlackIcon size={16} />
            <span className="volumeDetailsSidebar-actions-action-text">
              {t('pages.volumeDetails.actions.downloadAll')}
            </span>
          </Link>
        )}
        {renderMetadatas().map(metadata => (
          <Link
            key={metadata.file}
            className="volumeDetailsSidebar-actions-action"
            href={`https://${journalId || currentJournal?.code}.episciences.org/public/volumes/${volume?.id}/${metadata.file}`}
            target="_blank"
            rel="noopener noreferrer"
            lang={language}
          >
            <DownloadBlackIcon size={16} />
            <span className="volumeDetailsSidebar-actions-action-text">
              {metadata.title?.[language] || metadata.file}
            </span>
            <NewWindowNotice label={t('components.header.newWindow')} />
          </Link>
        ))}
      </div>
      {relatedVolumes.length > 0 && (
        <div className="volumeDetailsSidebar-relatedVolumes">
          <div className="volumeDetailsSidebar-relatedVolumes-title">
            {renderRelatedVolumesTitle()}
          </div>
          <div className="volumeDetailsSidebar-relatedVolumes-volumes">
            <div className="volumeDetailsSidebar-relatedVolumes-volumes-list">
              {relatedVolumes.map(relatedVolume => (
                <Link
                  key={relatedVolume.id}
                  href={`${PATHS.volumes}/${relatedVolume.id}`}
                  lang={language}
                  className={`volumeDetailsSidebar-relatedVolumes-volumes-list-volume ${relatedVolume.id === volume?.id && 'volumeDetailsSidebar-relatedVolumes-volumes-list-volume-current'}`}
                >
                  {relatedVolume.title
                    ? getLocalizedContent(relatedVolume.title, language).value || ''
                    : ''}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
