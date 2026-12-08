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
        <div className="header-postheader-search-delimiter"></div>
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
              disabled
            />
          </div>
          <div className="header-postheader-search-submit">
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
      {!isFocused && <div className="header-postheader-search-delimiter"></div>}

      <form className="header-postheader-search-form" onSubmit={handleSubmit}>
        {isFocused && (
          <button
            type="button"
            className="header-postheader-search-back"
            onClick={handleClose}
            aria-label={t('components.header.search.closeLabel')}
          >
            <CaretLeftGreyIcon size={16} ariaLabel={t('components.header.search.backAlt')} />
          </button>
        )}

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

        <div className="header-postheader-search-submit">
          {isFocused ? (
            <button type="submit">{t('components.header.search.searchButton')}</button>
          ) : (
            submitButton
          )}
        </div>
      </form>
    </div>
  );
}
