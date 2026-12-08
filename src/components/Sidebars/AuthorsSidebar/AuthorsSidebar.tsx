'use client';

import { Fragment } from 'react';
import { TFunction } from 'i18next';

import './AuthorsSidebar.scss';
import { alphabet } from '@/utils/filter';
import AuthorsSearchInput from '@/components/SearchInput/AuthorsSearchInput/AuthorsSearchInput';
import { handleKeyboardClick } from '@/utils/keyboard';

interface IAuthorsSidebarProps {
  readonly t: TFunction<'translation', undefined>;
  readonly search: string;
  readonly onSearchCallback: (search: string) => void;
  readonly activeLetter: string;
  readonly onSetActiveLetterCallback: (letter: string) => void;
  readonly lettersRange?: Record<string, number>;
}

export default function AuthorsSidebar({
  t,
  search,
  onSearchCallback,
  activeLetter,
  onSetActiveLetterCallback,
  lettersRange,
}: IAuthorsSidebarProps): React.JSX.Element {
  const renderLetter = (
    value: string,
    label: string,
    customClassName?: string
  ): React.JSX.Element => {
    let className = 'authorsSidebar-letters-letter';

    if (activeLetter === value) {
      className += ` authorsSidebar-letters-letter-active`;
    }

    if (customClassName) {
      className += ` ${customClassName}`;
    }

    if (lettersRange) {
      const lettersRangeKey = value === 'others' ? 'Others' : value;

      if (!lettersRange[lettersRangeKey]) {
        className += ` authorsSidebar-letters-letter-disabled`;
      }
    }

    return (
      <div
        className={className}
        role="button"
        tabIndex={0}
        onClick={(): void => onSetActiveLetterCallback(value)}
        onKeyDown={e => handleKeyboardClick(e, (): void => onSetActiveLetterCallback(value))}
      >
        {label}
      </div>
    );
  };

  return (
    <div className="authorsSidebar">
      <div className="authorsSidebar-search">
        <AuthorsSearchInput
          value={search}
          placeholder={t('pages.authors.searchName')}
          ariaLabel={t('pages.authors.searchAuthors')}
          onChangeCallback={onSearchCallback}
        />
      </div>
      <div className="authorsSidebar-letters">
        {alphabet.map(letter => (
          <Fragment key={letter}>{renderLetter(letter, letter)}</Fragment>
        ))}
        {renderLetter('others', t('pages.authors.others'), 'authorsSidebar-letters-letter-others')}
      </div>
    </div>
  );
}
