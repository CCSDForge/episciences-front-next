'use client';

import React from 'react';
import { FileGreyIcon, DownloadBlackIcon } from '@/components/icons';
import Image from 'next/image';
import { TFunction } from 'i18next';
import { Link } from '@/components/Link/Link';
import { IIssue } from '@/types/issue';
import { IJournal } from '@/types/journal';
import { PATHS } from '@/config/paths';

import './IssuesSection.scss';
import { getFileLinkLabel } from '@/utils/link-label';
import { VOLUME_TYPE, getVolumeLongLabel } from '@/utils/volume';

interface IIssuesSectionProps {
  readonly language: string;
  readonly t: TFunction<'translation', undefined>;
  readonly issues: IIssue[];
  readonly currentJournal: IJournal | null;
  readonly journalId?: string;
}

function IssuesSection({
  language,
  t,
  issues = [],
  currentJournal,
  journalId,
}: IIssuesSectionProps): React.JSX.Element {
  if (!issues || issues.length === 0) {
    return <></>;
  }

  const isValidIssue = (issue: IIssue) => {
    return !!issue && !!issue.id;
  };

  const displayJournalCode = (journalId || currentJournal?.code || '').toUpperCase();

  return (
    <div className="issuesSection">
      {issues.map((issue, index) => {
        if (!isValidIssue(issue)) return null;

        const issueYear = issue.year || '';
        const issueTitle = issue.title ? issue.title[language] : '';

        return (
          <div key={issue.id} className="issuesSection-card">
            {issue.tileImageURL ? (
              <Image
                className="issuesSection-card-tile"
                src={issue.tileImageURL}
                alt={issueTitle || (issue.num ? `Issue ${issue.num}` : 'Issue cover')}
                width={120}
                height={160}
                style={{ height: 'auto' }}
                sizes="120px"
              />
            ) : (
              <div className="issuesSection-card-template">
                <div className="issuesSection-card-template-code">{displayJournalCode}</div>
                <div className="issuesSection-card-template-volume">
                  {t('common.volumeCard.specialIssue')}
                </div>
                <div className="issuesSection-card-template-number">{issue.num}</div>
                <div className="issuesSection-card-template-year">{issueYear}</div>
              </div>
            )}
            <div className="issuesSection-card-text">
              <Link href={`${PATHS.volumes}/${issue.id}`}>
                <div className="issuesSection-card-text-volume">
                  {issue.num
                    ? `${t('common.volumeCard.specialIssue')} ${issue.num}`
                    : t('common.volumeCard.specialIssue')}
                </div>
              </Link>
              <div className="issuesSection-card-text-title">{issueTitle}</div>
              <div className="issuesSection-card-text-year">{issueYear}</div>
              <div className="issuesSection-card-text-count">
                <FileGreyIcon size={16} className="issuesSection-card-text-count-icon" />
                <div className="issuesSection-card-text-count-text">
                  {issue.articles?.length > 1
                    ? `${issue.articles.length} ${t('common.articles')}`
                    : `${issue.articles?.length} ${t('common.article')}`}
                </div>
              </div>
              {issue.downloadLink && (
                <Link
                  href={issue.downloadLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="issuesSection-card-text-download"
                  aria-label={getFileLinkLabel(
                    t('pages.articleDetails.download.openPDF'),
                    getVolumeLongLabel(
                      { num: issue.num, types: [VOLUME_TYPE.SPECIAL_ISSUE] },
                      issueTitle,
                      t
                    ),
                    t('components.header.newWindow')
                  )}
                >
                  <DownloadBlackIcon size={16} className="issuesSection-card-text-download-icon" />
                  <div className="issuesSection-card-text-download-text">{t('common.pdf')}</div>
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default React.memo(IssuesSection);
