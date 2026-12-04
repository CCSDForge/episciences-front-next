'use client';

import React, { useId, useState, ReactNode } from 'react';
import { CaretUpGreyIcon, CaretDownGreyIcon } from '@/components/icons';

interface SidebarCollapsibleWrapperProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly initialOpen?: boolean;
  readonly className?: string;
}

/**
 * Client-side wrapper for collapsible sections in the sidebar
 * Provides progressive enhancement: content is visible in HTML, JavaScript adds interactivity
 */
export default function SidebarCollapsibleWrapper({
  title,
  children,
  initialOpen = true,
  className = 'articleDetailsSidebar-publicationDetails',
}: SidebarCollapsibleWrapperProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const contentId = useId();
  const contentOpenedClass = isOpen ? `${className}-content-opened` : '';

  return (
    <div className={className}>
      <button
        type="button"
        className={`${className}-title`}
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className={`${className}-title-text`}>{title}</div>
        {/* Decorative: the open/closed state is conveyed by aria-expanded */}
        {isOpen ? (
          <CaretUpGreyIcon size={16} className={`${className}-title-caret`} />
        ) : (
          <CaretDownGreyIcon size={16} className={`${className}-title-caret`} />
        )}
      </button>
      <div id={contentId} className={`${className}-content ${contentOpenedClass}`}>
        {children}
      </div>
    </div>
  );
}
