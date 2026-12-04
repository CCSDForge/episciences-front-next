'use client';

import { useEffect, useId, useRef } from 'react';
import { TFunction } from 'i18next';
import { DownloadBlackIcon, QuoteBlackIcon } from '@/components/icons';
import DownloadArticleButton from '@/components/DownloadArticleButton/DownloadArticleButton';
import { PATHS } from '@/config/paths';
import { useCitationsDropdown } from '@/hooks/useCitationsDropdown';
import { ICitation } from '@/utils/article';
import { AvailableLanguage } from '@/utils/i18n';
import { getFileLinkLabel } from '@/utils/link-label';
import './ArticleCardActions.scss';

interface IArticleCardActionsProps {
  readonly language: AvailableLanguage;
  readonly rvcode?: string;
  readonly t: TFunction<'translation', undefined>;
  readonly article: {
    readonly id: number;
    readonly title: string;
    readonly pdfLink?: string;
  };
}

/**
 * "PDF" download link and "Cite" disclosure shown at the bottom of article cards.
 *
 * The citation picker follows the disclosure pattern (button + aria-expanded/aria-controls)
 * rather than the ARIA menu pattern: the latter requires roving focus with arrow keys,
 * whereas a disclosure lets keyboard users simply Tab through the citation formats.
 * Escape closes the panel and returns focus to the trigger when it was inside it.
 */
export default function ArticleCardActions({
  language,
  rvcode,
  t,
  article,
}: IArticleCardActionsProps): React.JSX.Element {
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);

  const {
    citations,
    citationsUnavailable,
    showCitationsDropdown,
    citationsDropdownRef,
    copyCitation,
    closeCitationsDropdown,
    handleTriggerMouseEnter,
    handleTriggerClick,
    handleTriggerMouseLeave,
    handleDropdownMouseEnter,
    handleDropdownMouseLeave,
  } = useCitationsDropdown(article.id, rvcode, t);

  const handleCopy = (citation: ICitation): void => {
    copyCitation(citation);
    // The focused button is about to be hidden: keep focus on a visible element.
    triggerRef.current?.focus();
  };

  // While the panel is open:
  // - Escape dismisses it, whether opened by hover or keyboard (WCAG 1.4.13). Focus only goes
  //   back to the trigger if it was inside the component, so a hover-opened panel does not
  //   steal focus from elsewhere on the page.
  // - moving keyboard focus outside the component closes it (no orphan popover after Tab).
  useEffect(() => {
    if (!showCitationsDropdown) return;

    const isInside = (node: EventTarget | null): boolean =>
      node instanceof Node && (citationsDropdownRef.current?.contains(node) ?? false);

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      const hadFocus = isInside(document.activeElement);
      closeCitationsDropdown();
      if (hadFocus) triggerRef.current?.focus();
    };

    const handleFocusIn = (event: FocusEvent): void => {
      if (!isInside(event.target)) closeCitationsDropdown();
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', handleFocusIn);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', handleFocusIn);
    };
  }, [showCitationsDropdown, closeCitationsDropdown, citationsDropdownRef]);

  return (
    <div className="articleCardActions">
      {article.pdfLink && (
        <DownloadArticleButton
          downloadHref={`/${language}/${PATHS.articles}/${article.id}/download`}
          ariaLabel={getFileLinkLabel(
            t('pages.articleDetails.download.openPDF'),
            article.title,
            t('components.header.newWindow')
          )}
        >
          <span className="articleCardActions-action">
            <DownloadBlackIcon size={16} className="articleCardActions-action-icon" />
            <span className="articleCardActions-action-text">{t('common.pdf')}</span>
          </span>
        </DownloadArticleButton>
      )}
      {Boolean(article.id) && (
        <div ref={citationsDropdownRef} className="articleCardActions-cite">
          <button
            ref={triggerRef}
            type="button"
            aria-expanded={showCitationsDropdown}
            aria-controls={panelId}
            aria-label={`${t('common.cite')} - ${article.title}`}
            className="articleCardActions-action articleCardActions-cite-trigger"
            onMouseEnter={handleTriggerMouseEnter}
            onMouseLeave={handleTriggerMouseLeave}
            onClick={handleTriggerClick}
          >
            <QuoteBlackIcon size={16} className="articleCardActions-action-icon" />
            <span className="articleCardActions-action-text">{t('common.cite')}</span>
          </button>
          <div
            id={panelId}
            hidden={!showCitationsDropdown}
            role="group"
            aria-label={t('common.cite')}
            className="articleCardActions-cite-panel"
            onMouseEnter={handleDropdownMouseEnter}
            onMouseLeave={handleDropdownMouseLeave}
          >
            {citations.length > 0 ? (
              <ul className="articleCardActions-cite-panel-list">
                {citations.map(citation => (
                  <li key={citation.key}>
                    <button type="button" onClick={(): void => handleCopy(citation)}>
                      {citation.key}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p role="status" className="articleCardActions-cite-panel-status">
                {citationsUnavailable ? t('common.citationsUnavailable') : t('common.loading')}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
