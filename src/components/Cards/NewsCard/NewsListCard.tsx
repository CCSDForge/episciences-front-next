'use client';

import React, { MouseEvent, useState } from 'react';
import { Link } from '@/components/Link/Link';
import MarkdownRenderer from '@/components/MarkdownRenderer/MarkdownRenderer';
import { TFunction } from 'i18next';
import { ExternalLinkBlackIcon } from '@/components/icons';
import './NewsCard.scss';

import { INews } from '@/types/news';
import { formatDate } from '@/utils/date';
import { AvailableLanguage } from '@/utils/i18n';
import { getLocalizedContent } from '@/utils/content-fallback';
import { truncate } from '@/utils/string';
import { generateIdFromText } from '@/utils/markdown';
import { handleKeyboardClick } from '@/utils/keyboard';
import NewWindowNotice from '@/components/NewWindowNotice/NewWindowNotice';

const MAX_CONTENT_LENGTH = 400;

interface INewsListCardProps {
  readonly language: AvailableLanguage;
  readonly t: TFunction<'translation', undefined>;
  readonly news: INews;
}

function NewsListCard({ language, t, news }: INewsListCardProps): React.JSX.Element {
  const [showFullContent, setShowFullContent] = useState(false);

  const toggleFullContent = (e: MouseEvent): void => {
    e.stopPropagation();
    setShowFullContent(prev => !prev);
  };

  const handleToggleKeyDown = (e: React.KeyboardEvent): void => {
    handleKeyboardClick(e, (evt): void => {
      evt.stopPropagation();
      setShowFullContent(prev => !prev);
    });
  };

  const renderContent = (): React.JSX.Element | null => {
    const { value: content, isAvailable } = getLocalizedContent(news.content, language);

    if (!isAvailable) {
      if (!news.content) return null;
      return (
        <div className="newsCard-content-content">
          <em>{t('common.contentNotInLanguage')}</em>
        </div>
      );
    }

    const isTruncated = content.length > MAX_CONTENT_LENGTH;

    return (
      <div className="newsCard-content-content">
        <MarkdownRenderer>
          {showFullContent ? content : truncate(content, MAX_CONTENT_LENGTH)}
        </MarkdownRenderer>
        {isTruncated && (
          <div
            onClick={(e): void => toggleFullContent(e)}
            onKeyDown={handleToggleKeyDown}
            role="button"
            tabIndex={0}
            aria-expanded={showFullContent}
            className="newsCard-content-content-toggle"
          >
            {showFullContent ? t('common.readLess') : t('common.readMore')}
          </div>
        )}
      </div>
    );
  };

  return (
    <div id={generateIdFromText(news.id.toString())} className="newsCard">
      <div className="newsCard-publicationDate">{formatDate(news.publicationDate, language)}</div>
      <div className="newsCard-content">
        <div className="newsCard-content-title">
          {getLocalizedContent(news.title, language).value}
        </div>
        {renderContent()}
        {news.link && (
          <div className="newsCard-content-read">
            <Link
              href={news.link}
              lang={language}
              target="_blank"
              prefetch={false}
              onClick={(e: MouseEvent<HTMLAnchorElement>) => e.stopPropagation()}
            >
              <ExternalLinkBlackIcon size={16} className="newsCard-content-read-icon" />
              <div className="newsCard-content-read-text">{t('common.read')}</div>
              <NewWindowNotice label={t('components.header.newWindow')} />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default React.memo(NewsListCard);
