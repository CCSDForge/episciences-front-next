'use client';

import { TFunction } from 'i18next';
import './ToggleAllAbstractsButton.scss';

interface IToggleAllAbstractsButtonProps {
  readonly allOpened: boolean;
  readonly onToggle: () => void;
  readonly t: TFunction<'translation', undefined>;
  /** Page-specific class for placement and typography. */
  readonly className?: string;
}

/**
 * "Show all abstracts" / "Hide all abstracts" control of article lists.
 * The resulting state change is announced through the LiveRegion fed by `useAbstractsToggle`.
 */
export default function ToggleAllAbstractsButton({
  allOpened,
  onToggle,
  t,
  className,
}: IToggleAllAbstractsButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={className ? `toggleAllAbstractsButton ${className}` : 'toggleAllAbstractsButton'}
      onClick={onToggle}
    >
      {allOpened ? t('common.toggleAbstracts.hideAll') : t('common.toggleAbstracts.showAll')}
    </button>
  );
}
