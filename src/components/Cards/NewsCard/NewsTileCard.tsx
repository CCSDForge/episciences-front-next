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

export type NewsTileCardState = 'expanded' | 'blurred' | 'default';

interface INewsTileCardProps {
  readonly language: AvailableLanguage;
  readonly t: TFunction<'translation', undefined>;
  readonly news: INews;
  readonly state: NewsTileCardState;
  readonly onToggle: () => void;
}

function NewsTileCard({
  language,
  t,
  news,
  state,
  onToggle,
}: INewsTileCardProps): React.JSX.Element {
  const [showFullContent, setShowFullContent] = useState(false);
  const cardId = generateIdFromText(news.id.toString());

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
            onClick={(e: MouseEvent): void => {
              e.stopPropagation();
              setShowFullContent(prev => !prev);
            }}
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

  if (state === 'expanded') {
    return (
      <div
        id={cardId}
        className="newsCard newsCard-tile newsCard-tile-full"
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={e => handleKeyboardClick(e, onToggle)}
      >
        <div className="newsCard-tile-full-initial">
          <div className="newsCard-content newsCard-content-tile-full">
            <div className="newsCard-content-title newsCard-content-title-tile">
              {getLocalizedContent(news.title, language).value}
            </div>
            <div className="newsCard-tile-anchor">
              <div className="newsCard-publicationDate newsCard-publicationDate-tile">
                {formatDate(news.publicationDate, language)}
              </div>
            </div>
          </div>
        </div>
        <div className="newsCard-tile-full-expanded">
          {renderContent()}
          {news.link && (
            <div className="newsCard-content-read newsCard-content-read-full">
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

  return (
    <div
      id={cardId}
      className={
        state === 'blurred' ? 'newsCard newsCard-tile newsCard-tile-blur' : 'newsCard newsCard-tile'
      }
      role="button"
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={e => handleKeyboardClick(e, onToggle)}
    >
      <div className="newsCard-content newsCard-content-tile">
        <div className="newsCard-content-title newsCard-content-title-tile">
          {getLocalizedContent(news.title, language).value}
        </div>
        <div className="newsCard-tile-anchor">
          <div className="newsCard-publicationDate newsCard-publicationDate-tile">
            {formatDate(news.publicationDate, language)}
          </div>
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
    </div>
  );
}

export default React.memo(NewsTileCard);
