'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { TFunction } from 'i18next';
import { useFetchArticleMetadataQuery } from '@/store/features/article/article.query';
import {
  CITATION_TEMPLATE,
  ICitation,
  METADATA_TYPE,
  copyToClipboardCitation,
  getCitations,
} from '@/utils/article';

export interface IUseCitationsDropdownReturn {
  citations: ICitation[];
  /** True once both exports have settled and no citation could be built (e.g. API 404). */
  citationsUnavailable: boolean;
  showCitationsDropdown: boolean;
  citationsDropdownRef: React.RefObject<HTMLDivElement | null>;
  copyCitation: (citation: ICitation) => void;
  closeCitationsDropdown: () => void;
  handleTriggerMouseEnter: () => void;
  handleTriggerClick: () => void;
  handleTriggerMouseLeave: () => void;
  handleDropdownMouseEnter: () => void;
  handleDropdownMouseLeave: () => void;
}

export function useCitationsDropdown(
  articleId: number,
  rvcode: string | undefined,
  t: TFunction<'translation', undefined>
): IUseCitationsDropdownReturn {
  const [citations, setCitations] = useState<ICitation[]>([]);
  const [citationsUnavailable, setCitationsUnavailable] = useState(false);
  const [showCitationsDropdown, setShowCitationsDropdown] = useState(false);
  const [shouldLoadCitations, setShouldLoadCitations] = useState(false);

  const citationsDropdownRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set when hovering opened the dropdown, so the click that usually follows the hover
  // keeps it open instead of immediately toggling it closed.
  const openedByHoverRef = useRef(false);

  const {
    data: metadataCSL,
    isSuccess: isCSLSuccess,
    isError: isCSLError,
  } = useFetchArticleMetadataQuery(
    {
      rvcode: rvcode ?? '',
      paperid: articleId.toString(),
      type: METADATA_TYPE.CSL,
    },
    {
      skip: !articleId || !rvcode || !shouldLoadCitations,
    }
  );

  const {
    data: metadataBibTeX,
    isSuccess: isBibTeXSuccess,
    isError: isBibTeXError,
  } = useFetchArticleMetadataQuery(
    {
      rvcode: rvcode ?? '',
      paperid: articleId.toString(),
      type: METADATA_TYPE.BIBTEX,
    },
    {
      skip: !articleId || !rvcode || !shouldLoadCitations,
    }
  );

  // Cleanup close timer on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Close dropdown on touch outside
  useEffect(() => {
    const handleTouchOutside = (event: TouchEvent): void => {
      if (
        citationsDropdownRef.current &&
        !citationsDropdownRef.current.contains(event.target as Node)
      ) {
        setShowCitationsDropdown(false);
      }
    };

    document.addEventListener('touchstart', handleTouchOutside);

    return () => {
      document.removeEventListener('touchstart', handleTouchOutside);
    };
  }, []);

  const isCSLSettled = isCSLSuccess || isCSLError;
  const isBibTeXSettled = isBibTeXSuccess || isBibTeXError;

  // Build citation list once both CSL and BibTeX requests have settled.
  // The API may answer 404 when the export formats are not available for a
  // document: in that case, flag citations as unavailable instead of leaving
  // the dropdown stuck on "Loading".
  useEffect(() => {
    if (!isCSLSettled || !isBibTeXSettled) return;

    let cancelled = false;

    const fetchCitations = async () => {
      const fetchedCitations = await getCitations(metadataCSL as string | undefined);

      const bibtexIndex = fetchedCitations.findIndex(
        citation => citation.key === CITATION_TEMPLATE.BIBTEX
      );
      if (bibtexIndex !== -1 && metadataBibTeX) {
        fetchedCitations[bibtexIndex].citation = metadataBibTeX as string;
      }

      const usableCitations = fetchedCitations.filter(
        citation => citation.citation && citation.citation.trim() !== ''
      );

      if (cancelled) return;
      setCitations(usableCitations);
      setCitationsUnavailable(usableCitations.length === 0);
    };

    fetchCitations();

    return () => {
      cancelled = true;
    };
  }, [isCSLSettled, isBibTeXSettled, metadataCSL, metadataBibTeX]);

  const copyCitation = (citation: ICitation): void => {
    copyToClipboardCitation(citation, t);
    setShowCitationsDropdown(false);
  };

  const closeCitationsDropdown = useCallback((): void => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setShowCitationsDropdown(false);
  }, []);

  const handleTriggerMouseEnter = (): void => {
    setShouldLoadCitations(true);
    if (!showCitationsDropdown) openedByHoverRef.current = true;
    setShowCitationsDropdown(true);
  };

  const handleTriggerClick = (): void => {
    setShouldLoadCitations(true);
    if (openedByHoverRef.current) {
      openedByHoverRef.current = false;
      setShowCitationsDropdown(true);
      return;
    }
    setShowCitationsDropdown(prev => !prev);
  };

  const scheduleClose = (): void => {
    closeTimerRef.current = setTimeout(() => setShowCitationsDropdown(false), 150);
  };

  const cancelClose = (): void => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleTriggerMouseLeave = (): void => {
    openedByHoverRef.current = false;
    scheduleClose();
  };

  const handleDropdownMouseEnter = (): void => cancelClose();

  const handleDropdownMouseLeave = (): void => {
    cancelClose();
    setShowCitationsDropdown(false);
  };

  return {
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
  };
}
