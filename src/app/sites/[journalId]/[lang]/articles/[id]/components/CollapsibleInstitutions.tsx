'use client';

import { OrcidIcon, RorIcon, CaretUpIcon, CaretDownIcon } from '@/components/icons';
import { useId, useState } from 'react';
import { Link } from '@/components/Link/Link';
import { IInstitution } from '@/types/article';

interface Author {
  fullname: string;
  orcid?: string;
  institutionsKeys: number[];
}

interface CollapsibleInstitutionsProps {
  readonly authors: Author[];
  readonly institutions: IInstitution[];
  readonly isMobile: boolean;
  /** Server-translated accessible name of the affiliations toggle (state is given by aria-expanded). */
  readonly toggleLabel: string;
}

export default function CollapsibleInstitutions({
  authors,
  institutions,
  isMobile,
  toggleLabel,
}: CollapsibleInstitutionsProps): React.JSX.Element {
  const [openedInstitutions, setOpenedInstitutions] = useState(true);
  const institutionsId = useId();

  const renderAuthors = () => {
    return authors.map((author, index) => {
      const authorKey = `${author.fullname}-${author.institutionsKeys.join(',')}`;
      const authorName = (
        <>
          {author.fullname}
          {author.orcid && (
            <Link
              href={`${author.orcid}`}
              title={author.orcid}
              target="_blank"
              rel="noopener noreferrer"
            >
              {' '}
              <OrcidIcon
                size={16}
                className="articleDetails-content-article-authors-author-orcid"
                ariaLabel="ORCID"
              />
            </Link>
          )}
        </>
      );

      const authorInstitutions = author.institutionsKeys.map(key => (
        <sup key={key} className="articleDetails-content-article-authors-institution-key">
          {' '}
          ({key + 1})
        </sup>
      ));

      return (
        <span key={authorKey} className="articleDetails-content-article-authors-author">
          {authorName}
          {authorInstitutions}
          {index < authors.length - 1 && ', '}
        </span>
      );
    });
  };

  const renderInstitutions = () => {
    if (!institutions?.length) return null;
    if (!openedInstitutions) return null;

    return (
      <>
        {institutions.map((institution, index) => (
          <div key={`${institution.rorId || institution.name}-${index}`}>
            ({index + 1}) {institution.name}
            {institution.rorId && (
              <Link
                href={institution.rorId}
                title="Research Organization Registry"
                target="_blank"
                rel="noopener noreferrer"
              >
                {' '}
                <RorIcon
                  size={16}
                  className="articleDetails-content-article-institutions-ror"
                  ariaLabel="ROR"
                />
              </Link>
            )}
          </div>
        ))}
      </>
    );
  };

  return (
    <>
      {institutions.length > 0 ? (
        <>
          <div
            className={`articleDetails-content-article-authors articleDetails-content-article-authors-withInstitutions ${isMobile && 'articleDetails-content-article-authors-withInstitutions-mobile'}`}
          >
            <div>{renderAuthors()}</div>
            <button
              type="button"
              className="articleDetails-content-article-authors-withInstitutions-caret"
              aria-expanded={openedInstitutions}
              aria-controls={institutionsId}
              aria-label={toggleLabel}
              onClick={(): void => setOpenedInstitutions(!openedInstitutions)}
            >
              {openedInstitutions ? <CaretUpIcon size={16} /> : <CaretDownIcon size={16} />}
            </button>
          </div>
          <div
            id={institutionsId}
            className={`articleDetails-content-article-institutions ${isMobile && 'articleDetails-content-article-institutions-mobile'}`}
          >
            {renderInstitutions()}
          </div>
        </>
      ) : (
        <div
          className={`articleDetails-content-article-authors ${isMobile && 'articleDetails-content-article-authors-mobile'}`}
        >
          {renderAuthors()}
        </div>
      )}
    </>
  );
}
