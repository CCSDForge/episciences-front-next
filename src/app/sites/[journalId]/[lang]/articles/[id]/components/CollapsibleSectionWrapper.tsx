'use client';

import React, { useEffect, useId, useRef, useState, ReactNode } from 'react';
import CollapsibleSectionHeader from '@/components/CollapsibleSectionHeader/CollapsibleSectionHeader';

interface CollapsibleSectionWrapperProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly initialOpen?: boolean;
  readonly sectionKey: string;
}

/**
 * Client-side wrapper for collapsible article sections (Abstract, Keywords, References...).
 * Provides progressive enhancement: content is visible in HTML, JavaScript adds interactivity.
 *
 * The section title is an `<h2>` whose button controls the panel (`aria-controls`). A collapsed
 * panel is hidden with `hidden="until-found"`, so browser Find-in-Page can still match its text
 * and reopen it (`beforematch` event). React renders `hidden` as a boolean attribute and has no
 * `onBeforeMatch` prop, so both are applied through the DOM after hydration; the server markup
 * only depends on `initialOpen`, which keeps hydration consistent. Browsers without
 * `until-found` support treat the value as a plain `hidden` (`display: none`).
 */
export default function CollapsibleSectionWrapper({
  title,
  children,
  initialOpen = true,
  sectionKey,
}: CollapsibleSectionWrapperProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const toggleSection = (): void => setIsOpen(open => !open);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (isOpen) {
      panel.removeAttribute('hidden');
    } else {
      panel.setAttribute('hidden', 'until-found');
    }
  }, [isOpen]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const open = (): void => setIsOpen(true);
    panel.addEventListener('beforematch', open);
    return () => panel.removeEventListener('beforematch', open);
  }, []);

  return (
    <div className="articleDetails-content-article-section">
      <CollapsibleSectionHeader
        triggerClassName="articleDetails-content-article-section-title"
        headingClassName="articleDetails-content-article-section-title-text"
        caretClassName="articleDetails-content-article-section-title-caret"
        as="h2"
        controlsId={panelId}
        title={title}
        isOpen={isOpen}
        onToggle={toggleSection}
      />
      <div
        ref={panelRef}
        id={panelId}
        className="articleDetails-content-article-section-content"
        hidden={!initialOpen}
      >
        {children}
      </div>
    </div>
  );
}
