'use client';

import { useCallback, useState } from 'react';
import { TFunction } from 'i18next';
import { toggleInSet } from '@/utils/set';

export interface IUseAbstractsToggleReturn {
  /** True after "Show all abstracts", false after "Hide all abstracts" (initial state). */
  allOpened: boolean;
  /** Whether the abstract of the given article is currently expanded. */
  isOpened: (articleId?: number) => boolean;
  /** Expands or collapses a single abstract. */
  toggle: (articleId?: number) => void;
  /** Expands or collapses every abstract and announces it to screen readers. */
  toggleAll: () => void;
  /** Message for a LiveRegion, set when every abstract is expanded or collapsed. */
  announcement: string;
}

/**
 * Open/closed state of article abstracts for a list with a "Show / Hide all abstracts" control.
 *
 * The state is stored as a global default (`allOpened`) plus the articles toggled individually
 * against it, rather than as the list of opened ids. "Show all" therefore also applies to
 * articles that are not rendered yet (other pages, filters removed later).
 */
export function useAbstractsToggle(
  t: TFunction<'translation', undefined>
): IUseAbstractsToggleReturn {
  const [allOpened, setAllOpened] = useState(false);
  const [toggledIds, setToggledIds] = useState<ReadonlySet<number>>(() => new Set());
  const [announcement, setAnnouncement] = useState('');

  const isOpened = useCallback(
    (articleId?: number): boolean =>
      articleId !== undefined && allOpened !== toggledIds.has(articleId),
    [allOpened, toggledIds]
  );

  const toggle = useCallback((articleId?: number): void => {
    if (!articleId) return;
    setToggledIds(prev => toggleInSet(prev, articleId));
  }, []);

  const toggleAll = useCallback((): void => {
    const next = !allOpened;
    setAllOpened(next);
    setToggledIds(new Set());
    setAnnouncement(
      next ? t('common.toggleAbstracts.allExpanded') : t('common.toggleAbstracts.allCollapsed')
    );
  }, [allOpened, t]);

  return { allOpened, isOpened, toggle, toggleAll, announcement };
}
