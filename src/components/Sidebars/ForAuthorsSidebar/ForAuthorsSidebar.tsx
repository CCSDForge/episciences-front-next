'use client';

import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { CaretUpGreyIcon, CaretDownGreyIcon } from '@/components/icons';
import './ForAuthorsSidebar.scss';

export interface IForAuthorsHeader {
  id: string;
  value: string;
  opened: boolean;
  children: IForAuthorsHeader[];
}

interface IForAuthorsSidebarProps {
  headers: IForAuthorsHeader[];
  toggleHeaderCallback: (id: string) => void;
}

export default function ForAuthorsSidebar({
  headers,
  toggleHeaderCallback,
}: Readonly<IForAuthorsSidebarProps>): React.JSX.Element {
  const { t } = useTranslation();
  const pathname = usePathname();

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, anchorId: string) => {
    e.preventDefault();
    const element = document.getElementById(anchorId);
    if (element) {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
      // Update URL without causing navigation
      window.history.pushState(null, '', `${pathname}#${anchorId}`);
    }
  };

  return (
    <nav className="forAuthorsSidebar" aria-label={t('common.tableOfContents')}>
      {headers.map(header => (
        <div key={header.id} className="forAuthorsSidebar-header">
          <div className="forAuthorsSidebar-header-title">
            <a
              href={`${pathname}#${header.id}`}
              onClick={e => handleAnchorClick(e, header.id)}
              className="forAuthorsSidebar-header-title-link"
            >
              <div className="forAuthorsSidebar-header-title-text">{header.value}</div>
            </a>
            {header.children.length > 0 && (
              <button
                type="button"
                className="forAuthorsSidebar-header-title-caret"
                aria-expanded={header.opened}
                aria-label={t('common.subsectionsOf', { title: header.value })}
                onClick={(): void => toggleHeaderCallback(header.id)}
              >
                {header.opened ? <CaretUpGreyIcon size={16} /> : <CaretDownGreyIcon size={16} />}
              </button>
            )}
          </div>
          {header.opened && (
            <div className="forAuthorsSidebar-header-subheaders">
              {header.children.map(subheader => (
                <a
                  key={subheader.id}
                  href={`${pathname}#${subheader.id}`}
                  onClick={e => handleAnchorClick(e, subheader.id)}
                  className="forAuthorsSidebar-header-subheaders-subheader-link"
                >
                  <div className="forAuthorsSidebar-header-subheaders-subheader">
                    {subheader.value}
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      ))}
    </nav>
  );
}
