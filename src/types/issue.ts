import { IVolume } from './volume';

// Interface spécifique aux numéros spéciaux qui étend IVolume
export type IIssue = Omit<IVolume, 'downloadLink'> & {
  downloadLink?: string;
  tileImageURL?: string;
};
