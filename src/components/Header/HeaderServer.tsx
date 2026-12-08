import Image from 'next/image';
import LogoTextIcon from '@/components/icons/brand/LogoTextIcon';
import { Link } from '@/components/Link/Link';
import SearchBar from './SearchBar';
import { logger } from '@/lib/logger';

const log = logger.child({ service: 'header' });
import LanguageDropdownWrapper from './LanguageDropdownWrapper';
import ThemeToggleWrapper from './ThemeToggleWrapper';
import MobileBurgerMenu from './MobileBurgerMenu';
import UserCircleIcon from '@/components/icons/ui/UserCircleIcon';
import SkipLink from '@/components/SkipLink/SkipLink';
import { getServerTranslations, t } from '@/utils/server-i18n';
import { getJournalByCode } from '@/services/journal';
import { menuConfig, getVisibleMenuItems, processMenuItemPath } from '@/config/menu';
import { fetchVolumes } from '@/services/volume';
import { getPublicJournalConfig } from '@/utils/env-loader';
import { renderInlineMarkdown } from '@/utils/markdown';
import fs from 'node:fs';
import path from 'node:path';
import './Header.scss';
import '@/components/SkipLink/SkipLink.scss';
import NewWindowNotice from '@/components/NewWindowNotice/NewWindowNotice';

const logoEpisciences = '/icons/logo-text.svg';

type MenuItemLike = { key: string; label: string; path: string };

function resolveLogoSrc(code: string | undefined, journalLogoFilename: string | undefined): string {
  if (!code) return logoEpisciences;
  try {
    const logoName = `logo-${code}.svg`;
    const logoPath = path.join(process.cwd(), 'public/logos', logoName);
    if (fs.existsSync(logoPath)) return `/logos/${logoName}`;
    if (journalLogoFilename) return `/logos/${journalLogoFilename}`;
  } catch (e) {
    log.warn('Error checking logo files:', e);
    if (journalLogoFilename) return `/logos/${journalLogoFilename}`;
  }
  return logoEpisciences;
}

function buildMobileSection(
  title: string | undefined,
  items: MenuItemLike[],
  translations: Parameters<typeof t>[1]
): { title?: string; items: MenuItemLike[] } | null {
  if (!items.length) return null;
  return {
    ...(title !== undefined ? { title } : {}),
    items: items.map(item => ({
      key: item.key,
      label: t(item.label, translations),
      path: item.path,
    })),
  };
}

interface HeaderServerProps {
  readonly lang?: string;
  readonly journalId?: string;
}

export default async function HeaderServer({
  lang = 'en',
  journalId,
}: HeaderServerProps): Promise<React.JSX.Element> {
  const episciencesUrl = process.env.NEXT_PUBLIC_EPISCIENCES_URL || 'https://www.episciences.org';

  // Fetch journal info to get the name and logo
  let journalName = 'Journal';
  let journalSubtitle: string | undefined = undefined;
  let journalLogoFilename: string | undefined = undefined; // To store the journal's logo filename
  let lastVolumeId = '';
  const code = journalId || process.env.NEXT_PUBLIC_JOURNAL_RVCODE;

  // Load journal-specific public configuration (for multi-tenant support)
  const journalPublicConfig = code ? getPublicJournalConfig(code) : {};
  const episciencesManagerUrl = journalPublicConfig.NEXT_PUBLIC_EPISCIENCES_MANAGER;

  try {
    if (code) {
      const [journal, volumesData] = await Promise.all([
        getJournalByCode(code),
        fetchVolumes({
          rvcode: code,
          language: lang,
          page: 1,
          itemsPerPage: 1,
          types: [],
          years: [],
        }).catch(() => ({ data: [] })),
      ]);

      journalName =
        journal?.name || journal?.title?.[lang as keyof typeof journal.title] || 'Journal';
      journalSubtitle = journal?.subtitle;
      journalLogoFilename = journal?.logo; // Get the logo filename if available

      if (volumesData?.data?.[0]?.id) {
        lastVolumeId = volumesData.data[0].id.toString();
      }
    }
  } catch (error) {
    log.error('Failed to fetch journal in HeaderServer:', error);
  }

  const logoSrc = resolveLogoSrc(code, journalLogoFilename);

  // Compute sign-in link URL (same base as Submit button, plus the login path)
  const submitManagerLink =
    episciencesManagerUrl && code
      ? `${episciencesManagerUrl}/${code}`
      : episciencesManagerUrl || null;
  const signInUrl = submitManagerLink ? `${submitManagerLink}/user/login` : null;

  // Determine if multiple languages are available (for separator rendering)
  const acceptedLanguagesStr =
    journalPublicConfig?.NEXT_PUBLIC_JOURNAL_ACCEPTED_LANGUAGES ||
    process.env.NEXT_PUBLIC_JOURNAL_ACCEPTED_LANGUAGES ||
    '';
  const acceptedLanguages = acceptedLanguagesStr
    ? acceptedLanguagesStr
        .split(',')
        .map((l: string) => l.trim())
        .filter(Boolean)
    : ['en', 'fr'];
  const hasMultipleLanguages = acceptedLanguages.length > 1;

  // Load translations for the current language
  const translations = await getServerTranslations(lang);

  // Prepare visible menu items with dynamic path replacements
  const visibleContentItems = getVisibleMenuItems(
    menuConfig.dropdowns.content,
    journalPublicConfig
  ).map(item => processMenuItemPath(item, { lastVolumeId }));
  const visibleAboutItems = getVisibleMenuItems(menuConfig.dropdowns.about, journalPublicConfig);
  const visiblePublishItems = getVisibleMenuItems(
    menuConfig.dropdowns.publish,
    journalPublicConfig
  );
  const visibleStandaloneItems = getVisibleMenuItems(menuConfig.standalone, journalPublicConfig);

  return (
    <header className="header" role="banner">
      {/* Skip Links - Only visible on keyboard focus (WCAG 2.4.1) */}
      <SkipLink href="#main-content">{t('components.header.skipToMain', translations)}</SkipLink>
      <SkipLink href="#search-bar">{t('components.header.skipToSearch', translations)}</SkipLink>

      {/* Pre-header - visible only when not reduced */}
      <div className="header-preheader">
        <div className="header-preheader-logo">
          <Link href={episciencesUrl} lang={lang}>
            <LogoTextIcon size={156} ariaLabel="Episciences" fetchPriority="high" />
          </Link>
        </div>
        <div className="header-preheader-links">
          <Link href={episciencesUrl} className="header-preheader-links-access" lang={lang}>
            {t('components.header.links.openAccessJournals', translations)}
          </Link>
          <div className="header-preheader-links-right">
            <ThemeToggleWrapper />
            <span className="header-signin-separator" aria-hidden="true">
              |
            </span>
            <LanguageDropdownWrapper lang={lang} acceptedLanguages={acceptedLanguages} />
            {signInUrl && (
              <>
                {hasMultipleLanguages && (
                  <span className="header-signin-separator" aria-hidden="true">
                    |
                  </span>
                )}
                <Link
                  href={signInUrl}
                  lang={lang}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="header-signin"
                >
                  <span className="header-signin-text">
                    {t('components.header.signIn', translations)}
                  </span>
                  <UserCircleIcon
                    className="header-signin-icon"
                    ariaLabel={t('components.header.signIn', translations)}
                    size={28}
                  />
                  <NewWindowNotice label={t('components.header.newWindow', translations)} />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Journal header - visible only when not reduced */}
      <div className="header-journal">
        <div className="header-journal-logo">
          <Link href="/" lang={lang}>
            <Image
              src={logoSrc}
              alt={`${journalName} logo`}
              // Next.js 16: `priority` is deprecated; above the fold, so fetch it early.
              loading="eager"
              fetchPriority="high"
              width={260}
              height={150}
              style={{ width: 'auto', height: 'auto' }}
              unoptimized
            />
          </Link>
        </div>
        <div className="header-journal-title">
          <span className="header-journal-title-main">{journalName}</span>
          {journalSubtitle && (
            <span className="header-journal-subtitle">{renderInlineMarkdown(journalSubtitle)}</span>
          )}
        </div>
      </div>

      {/* Reduced journal header - visible only when reduced */}
      <div className="header-reduced-journal">
        <div className="header-reduced-journal-logo">
          <Link href="/" lang={lang}>
            <Image
              src={logoSrc}
              alt={`${journalName} logo`}
              // Hidden until the header is reduced: default lazy loading defers it (same URL as
              // the full logo, so it is usually already cached by then).
              width={160}
              height={38}
              style={{ width: 'auto', height: 'auto' }}
              unoptimized
            />
          </Link>
        </div>
        <div className="header-reduced-journal-blank">
          <span>{journalName}</span>
        </div>
        <div className="header-reduced-journal-dropdown">
          <ThemeToggleWrapper />
          <span className="header-signin-separator" aria-hidden="true">
            |
          </span>
          <LanguageDropdownWrapper lang={lang} acceptedLanguages={acceptedLanguages} />
          {signInUrl && (
            <>
              {hasMultipleLanguages && (
                <span className="header-signin-separator" aria-hidden="true">
                  |
                </span>
              )}
              <Link
                href={signInUrl}
                lang={lang}
                target="_blank"
                rel="noopener noreferrer"
                className="header-signin"
              >
                <span className="header-signin-text">
                  {t('components.header.signIn', translations)}
                </span>
                <UserCircleIcon
                  className="header-signin-icon"
                  ariaLabel={t('components.header.signIn', translations)}
                  size={28}
                />
                <NewWindowNotice label={t('components.header.newWindow', translations)} />
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Post-header navigation */}
      <nav
        className="header-postheader"
        aria-label={t('components.header.mainNavigation', translations)}
      >
        {/* Burger menu - visible only on mobile via CSS */}
        <MobileBurgerMenu
          lang={lang}
          menuLabel={t('components.header.menu', translations)}
          sections={[
            buildMobileSection(
              t('components.header.content', translations),
              visibleContentItems,
              translations
            ),
            buildMobileSection(
              t('components.header.about', translations),
              visibleAboutItems,
              translations
            ),
            buildMobileSection(undefined, visibleStandaloneItems, translations),
            buildMobileSection(
              t('components.header.publish', translations),
              visiblePublishItems,
              translations
            ),
          ].filter((s): s is NonNullable<typeof s> => s !== null)}
        />
        <div className="header-postheader-links">
          {/* CONTENT Dropdown */}
          <div className="header-postheader-links-dropdown">
            <Link href="/articles" lang={lang}>
              {t('components.header.content', translations)}
            </Link>
            <div className="header-postheader-links-dropdown-content">
              <div className="header-postheader-links-dropdown-content-links header-postheader-links-dropdown-content-links-large-fr">
                {visibleContentItems.map(item => (
                  <Link key={item.key} href={item.path} lang={lang}>
                    {t(item.label, translations)}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* ABOUT Dropdown */}
          <div className="header-postheader-links-dropdown">
            <Link href="/about" lang={lang}>
              {t('components.header.about', translations)}
            </Link>
            <div className="header-postheader-links-dropdown-content">
              <div className="header-postheader-links-dropdown-content-links">
                {visibleAboutItems.map(item => (
                  <Link key={item.key} href={item.path} lang={lang}>
                    {t(item.label, translations)}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Standalone items (BOARDS) */}
          {visibleStandaloneItems.map(item => (
            <Link key={item.key} href={item.path} lang={lang}>
              {t(item.label, translations)}
            </Link>
          ))}

          {/* PUBLISH Dropdown - NEW - After Boards */}
          {visiblePublishItems.length > 0 && (
            <div className="header-postheader-links-dropdown">
              <Link href="/for-authors" lang={lang}>
                {t('components.header.publish', translations)}
              </Link>
              <div className="header-postheader-links-dropdown-content">
                <div className="header-postheader-links-dropdown-content-links header-postheader-links-dropdown-content-links-publish">
                  {visiblePublishItems.map(item => (
                    <Link key={item.key} href={item.path} lang={lang}>
                      {t(item.label, translations)}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Search form */}
        <SearchBar lang={lang} episciencesManagerUrl={episciencesManagerUrl} journalCode={code} />
      </nav>
    </header>
  );
}
