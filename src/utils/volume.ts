import {
  IVolume,
  IVolumeMetadata,
  IVolumeSettingsProceeding,
  RawVolume,
  RawVolumeMetadata,
} from '@/types/volume';
import { AvailableLanguage } from './i18n';
import { decodeHtmlEntitiesRecord } from './html-entities';

export function formatVolumeMetadata(metadata: RawVolumeMetadata): IVolumeMetadata {
  return {
    file: metadata.file,
    title: decodeHtmlEntitiesRecord(metadata.title),
    content: metadata.content,
    createdAt: metadata.date_creation,
    updatedAt: metadata.date_updated,
  };
}

export const formatVolume = (
  rvcode: string,
  language: AvailableLanguage,
  volume: RawVolume
): IVolume => {
  let metadatas: IVolumeMetadata[] = [];
  let tileImageURL = undefined;

  if (volume['metadata']?.length) {
    metadatas = volume['metadata'].map(meta => formatVolumeMetadata(meta));

    if (metadatas.length > 0) {
      const tileFile = metadatas.find(
        metadata => metadata['file'] && metadata['title']?.[language] === 'tile'
      )?.file;
      if (tileFile) {
        tileImageURL = `https://${rvcode}.episciences.org/public/volumes/${volume['vid']}/${tileFile}`;
      }
    }
  }

  let settingsProceeding: IVolumeSettingsProceeding[] = [];
  if (volume['settings_proceeding']?.length) {
    settingsProceeding = volume['settings_proceeding'];
  }

  return {
    ...volume,
    id: volume['vid'],
    num: volume['vol_num'],
    title: volume['titles'],
    description: volume['descriptions'],
    year: volume['vol_year'],
    types: volume['vol_type'],
    articles: volume['papers'],
    downloadLink: `https://${rvcode}.episciences.org/volumes-full/${volume['vid']}/${volume['vid']}.pdf`,
    metadatas: metadatas,
    tileImageURL,
    settingsProceeding: settingsProceeding,
  };
};

export enum VOLUME_TYPE {
  SPECIAL_ISSUE = 'special_issue',
  PROCEEDINGS = 'proceedings',
}

export const volumeTypes: { labelPath: string; value: string }[] = [
  { labelPath: 'pages.volumes.types.specialIssues', value: VOLUME_TYPE.SPECIAL_ISSUE },
  { labelPath: 'pages.volumes.types.proceedings', value: VOLUME_TYPE.PROCEEDINGS },
];

/**
 * Short label of a volume as shown on its card: "Volume 5", "Special issue 3", "Proceedings 2".
 */
export function getVolumeLabel(
  volume: { num?: string | number | null; types?: string[] },
  t: (key: string) => string
): string {
  const num = volume.num != null ? ` ${volume.num}` : '';
  if (volume.types?.includes(VOLUME_TYPE.PROCEEDINGS)) {
    return `${t('common.volumeCard.proceeding')}${num}`;
  }
  if (volume.types?.includes(VOLUME_TYPE.SPECIAL_ISSUE)) {
    return `${t('common.volumeCard.specialIssue')}${num}`;
  }
  return `${t('common.volumeCard.volume')}${num}`;
}

/**
 * Label followed by the volume title when it adds something: "Volume 5 - Category theory".
 * When the title already starts with the label ("Volume 5 (2023)"), the title alone is used.
 */
export function getVolumeLongLabel(
  volume: { num?: string | number | null; types?: string[] },
  title: string | undefined,
  t: (key: string) => string
): string {
  const label = getVolumeLabel(volume, t);
  const trimmedTitle = title?.trim();
  if (!trimmedTitle) return label;
  // A title like "Volume 5 (2023)" already carries the label, but "Volume 50" or
  // "Proceedings 2023" does not carry "Volume 5" / "Proceedings 2"
  if (titleStartsWithLabel(trimmedTitle, label)) return trimmedTitle;
  return `${label} - ${trimmedTitle}`;
}

/** Case-insensitive prefix match that must end on a word or number boundary. */
function titleStartsWithLabel(title: string, label: string): boolean {
  if (!title.toLowerCase().startsWith(label.toLowerCase())) return false;
  const next = title.charAt(label.length);
  return next === '' || !/[\p{L}\p{N}]/u.test(next);
}
