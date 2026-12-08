'use client';

import { ChangeEvent, useId } from 'react';
import { SearchIcon } from '@/components/icons';
import './AuthorsSearchInput.scss';

interface IAuthorsSearchInputProps {
  readonly value: string;
  readonly placeholder: string;
  readonly onChangeCallback: (search: string) => void;
  /** Translated label for screen readers (rendered as a visually hidden <label>). */
  readonly ariaLabel: string;
}

export default function AuthorsSearchInput({
  value,
  placeholder,
  onChangeCallback,
  ariaLabel,
}: IAuthorsSearchInputProps): React.JSX.Element {
  const inputId = useId();

  return (
    <div className="authorsSearchInput">
      <label htmlFor={inputId} className="sr-only">
        {ariaLabel}
      </label>
      <input
        id={inputId}
        type="search"
        className="authorsSearchInput-input"
        value={value}
        placeholder={placeholder}
        onChange={(e: ChangeEvent<HTMLInputElement>): void => onChangeCallback(e.target.value)}
        aria-label={ariaLabel}
      />
      <SearchIcon size={16} className="authorsSearchInput-icon" />
    </div>
  );
}
