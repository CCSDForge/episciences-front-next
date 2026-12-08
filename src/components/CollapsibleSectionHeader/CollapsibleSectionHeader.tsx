'use client';

import { ElementType, ReactNode } from 'react';
import { CaretUpBlackIcon, CaretDownBlackIcon } from '@/components/icons';
import './CollapsibleSectionHeader.scss';

export interface CollapsibleSectionHeaderProps {
  /** Class(es) for the header row (layout, border, spacing). Pass the full string, including any conditional modifier. */
  readonly triggerClassName: string;
  /** Class for the heading/text element. Omitted entirely (no attribute) when not provided. */
  readonly headingClassName?: string;
  /** Class for the caret icon. Omitted entirely (no attribute) when not provided. */
  readonly caretClassName?: string;
  /** Element type wrapping `title` - a heading level, or a plain tag when the trigger isn't a real heading. Defaults to 'h2'. */
  readonly as?: ElementType;
  /** id placed on the heading element, e.g. as a scroll anchor target. */
  readonly headingId?: string;
  /** id of the content region this header controls; wired to aria-controls when provided. */
  readonly controlsId?: string;
  readonly title: ReactNode;
  readonly isOpen: boolean;
  readonly onToggle: () => void;
  readonly caretSize?: number;
}

/**
 * Header of a collapsible content section, following the WAI-ARIA Accordion pattern:
 * `<HeadingTag><button aria-expanded aria-controls>title</button></HeadingTag>` + a decorative
 * caret. The heading keeps its semantics (a `role="button"` wrapper would make it
 * presentational), and the native button brings keyboard support for free. The button's hit
 * area is stretched over the whole header row (CollapsibleSectionHeader.scss), so clicking the
 * caret or the empty space next to the title still toggles the section.
 *
 * Used by every "page with collapsible H2 sections" pattern in the app (About, Credits,
 * For Authors, Boards, Statistics, Article details) so the toggle wiring only needs to
 * be reasoned about - and fixed - in one place.
 */
export default function CollapsibleSectionHeader({
  triggerClassName,
  headingClassName,
  caretClassName,
  as: HeadingTag = 'h2',
  headingId,
  controlsId,
  title,
  isOpen,
  onToggle,
  caretSize = 16,
}: CollapsibleSectionHeaderProps): React.JSX.Element {
  return (
    <div className={`collapsibleSectionHeader ${triggerClassName}`}>
      <HeadingTag id={headingId} className={headingClassName}>
        <button
          type="button"
          className="collapsibleSectionHeader-button"
          aria-expanded={isOpen}
          aria-controls={controlsId}
          onClick={onToggle}
        >
          {title}
        </button>
      </HeadingTag>
      {/* Decorative: the open/closed state is conveyed by aria-expanded */}
      <span className="collapsibleSectionHeader-caret" aria-hidden="true">
        {isOpen ? (
          <CaretUpBlackIcon size={caretSize} className={caretClassName} />
        ) : (
          <CaretDownBlackIcon size={caretSize} className={caretClassName} />
        )}
      </span>
    </div>
  );
}
