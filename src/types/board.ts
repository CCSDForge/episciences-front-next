import { AvailableLanguage } from '@/utils/i18n';

export interface IBoardMemberAffiliation {
  label: string;
  rorId?: string;
}

export interface IBoardMemberAssignedSection {
  sid: number;
  titles: Record<AvailableLanguage, string>;
  title?: Record<AvailableLanguage, string>;
}

export interface IBoardMember {
  id: number;
  firstname: string;
  lastname: string;
  email?: string;
  biography?: string;
  roles: string[];
  affiliations: IBoardMemberAffiliation[];
  assignedSections: IBoardMemberAssignedSection[];
  twitter?: string;
  mastodon?: string;
  bluesky?: string;
  website?: string;
  orcid?: string;
  picture?: string;
}
