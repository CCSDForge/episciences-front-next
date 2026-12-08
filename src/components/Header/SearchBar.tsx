'use client';

import {
  SearchIcon,
  ExternalLinkIcon,
  CaretLeftGreyIcon,
  CloseBlackIcon,
} from '@/components/icons';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useIsHydrated } from '@/hooks/useIsHydrated';
import NewWindowNotice from '@/components/NewWindowNotice/NewWindowNotice';

interface SearchBarProps {
  readonly lang?: string;
  readonly episciencesManagerUrl?: string;
  readonly journalCode?: string;
}

export default function SearchBar({
  lang,
  episciencesManagerUrl,
  journalCode,
}: SearchBarProps): React.JSX.Element {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [isFocused, setIsFocused] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const isClient = useIsHydrated();
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Ensure i18n is initialized with the correct language. Rendering is gated on hydration
  // rather than on this effect, so the translated labels appear on the first client pass.
  useEffect(() => {
    if (lang && i18n.language !== lang) {
      i18n.changeLanguage(lang);
    }
  }, [lang, i18n]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsFocused(false);
      }
    };

    if (isFocused) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isFocused]);

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleClose = () => {
    setIsFocused(false);
    setSearchValue('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchValue.trim()) {
      // Navigate to search page with the search term
      router.push(`/search?terms=${encodeURIComponent(searchValue.trim())}`);
      // Reset the focused state after submission
      setIsFocused(false);
    }
  };

  const getSubmitManagerLink = (): string | null => {
    if (!episciencesManagerUrl) return null;
    return journalCode ? `${episciencesManagerUrl}/${journalCode}` : episciencesManagerUrl;
  };

  const submitManagerLink = getSubmitManagerLink();

  // Wait for client-side hydration to avoid mismatch. Keep this markup structurally identical to
  // the hydrated (unfocused) state below: same ids (the "skip to search" link targets
  // #search-bar), same icon and same submit control, so hydration causes no layout shift.
  if (!isClient) {
    return (
      <div id="search-bar" className="header-postheader-search">
        <div className="header-postheader-search-lead">
          <div className="header-postheader-search-delimiter"></div>
        </div>
        <form className="header-postheader-search-form">
          <div className="header-postheader-search-input">
            <SearchIcon
              size={16}
              className="header-postheader-search-input-icon"
              ariaLabel={t('components.header.search.iconAlt')}
            />
            <input
              id="search-input"
              type="text"
              placeholder={t('components.header.search.placeholder')}
              aria-label={t('components.header.search.placeholder')}
              // Controlled from the start: hydration reuses this same <input> element, so it
              // must not switch from uncontrolled to controlled.
              value={searchValue}
              readOnly
              disabled
            />
          </div>
          <div className="header-postheader-search-submit">
            <div className="header-postheader-search-submit-slot">
              {submitManagerLink ? (
                <a href={submitManagerLink} target="_blank" rel="noopener noreferrer">
                  {t('components.header.search.submitButton')}
                  <ExternalLinkIcon size={14} />
                  <NewWindowNotice label={t('components.header.newWindow')} />
                </a>
              ) : (
                <button type="button" disabled>
                  {t('components.header.search.submitButton')}
                  <ExternalLinkIcon size={14} />
                </button>
              )}
            </div>
            <div className="header-postheader-search-submit-slot" aria-hidden="true" inert>
              <button type="submit" disabled>
                {t('components.header.search.searchButton')}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  const submitButton = submitManagerLink ? (
    <a href={submitManagerLink} target="_blank" rel="noopener noreferrer">
      {t('components.header.search.submitButton')}
      <ExternalLinkIcon size={14} />
      <NewWindowNotice label={t('components.header.newWindow')} />
    </a>
  ) : (
    <button type="button" disabled>
      {t('components.header.search.submitButton')}
      <ExternalLinkIcon size={14} />
    </button>
  );

  return (
    <div
      id="search-bar"
      ref={searchContainerRef}
      className={`header-postheader-search ${isFocused ? 'header-postheader-search-focused' : ''}`}
    >
      {/* Fixed-width slot holding either the delimiter or the back button, so focusing the
          search does not change the bar width (the bar is right-aligned: any width change
          would slide the input sideways). */}
      <div className="header-postheader-search-lead">
        {isFocused ? (
          <button
            type="button"
            className="header-postheader-search-back"
            onClick={handleClose}
            aria-label={t('components.header.search.closeLabel')}
          >
            <CaretLeftGreyIcon size={16} ariaLabel={t('components.header.search.backAlt')} />
          </button>
        ) : (
          <div className="header-postheader-search-delimiter"></div>
        )}
      </div>

      <form className="header-postheader-search-form" onSubmit={handleSubmit}>

        <div className="header-postheader-search-input">
          <SearchIcon
            size={16}
            className="header-postheader-search-input-icon"
            ariaLabel={t('components.header.search.iconAlt')}
          />
          <input
            id="search-input"
            type="text"
            placeholder={t('components.header.search.placeholder')}
            value={searchValue}
            onChange={e => setSearchValue(e.target.value)}
            onFocus={handleFocus}
            aria-label={t('components.header.search.placeholder')}
          />
          {isFocused && searchValue && (
            <button
              type="button"
              className="header-postheader-search-clear"
              onClick={() => setSearchValue('')}
              aria-label={t('components.header.search.clearLabel')}
            >
              <CloseBlackIcon size={16} ariaLabel={t('components.header.search.clearAlt')} />
            </button>
          )}
        </div>

        {/* Both controls are always rendered in the same grid cell so the slot keeps the width
            of the longer label; the inactive one is hidden (visibility + inert + aria-hidden). */}
        <div className="header-postheader-search-submit">
          <div
            className="header-postheader-search-submit-slot"
            aria-hidden={isFocused || undefined}
            inert={isFocused || undefined}
          >
            {submitButton}
          </div>
          <div
            className="header-postheader-search-submit-slot"
            aria-hidden={!isFocused || undefined}
            inert={!isFocused || undefined}
          >
            <button type="submit">{t('components.header.search.searchButton')}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
