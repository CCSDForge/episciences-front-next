import Image from 'next/image';
import { Link } from '@/components/Link/Link';
import LogoSignIcon from '@/components/icons/brand/LogoSignIcon';
import { getServerTranslations, t } from '@/utils/server-i18n';
import { logger } from '@/lib/logger';

const log = logger.child({ service: 'footer' });
import { getJournalByCode } from '@/services/journal';
import { PATHS } from '@/config/paths';
import fs from 'node:fs';
import path from 'node:path';
import './Footer.scss';

const logoSmall = '/logos/logo-small.svg';

const INSIGHTS_URLS: Record<string, string> = {
  fr: 'https://insights.episciences.org/fr/',
  en: 'https://insights.episciences.org/en/',
  es: 'https://insights.episciences.org/es/',
};

const STATUS_URL = 'https://status.episciences.org/';

function resolveFooterLogoSrc(rvcode: string, journalLogo: string | undefined): string {
  try {
    const logoName = `logo-${rvcode}.svg`;
    const logoPath = path.join(process.cwd(), 'public/logos', logoName);
    if (fs.existsSync(logoPath)) return `/logos/${logoName}`;
    if (journalLogo) return `/logos/${journalLogo}`;
  } catch (e) {
    log.warn('Error checking footer logo file:', e);
    if (journalLogo) return `/logos/${journalLogo}`;
  }
  return logoSmall;
}

interface FooterServerProps {
  lang?: string;
  journalId?: string;
}

export default async function FooterServer({
  lang = 'en',
  journalId,
}: Readonly<FooterServerProps>): Promise<React.JSX.Element> {
  const rvcode = journalId || process.env.NEXT_PUBLIC_JOURNAL_RVCODE || 'journal';
  const episciencesUrl = process.env.NEXT_PUBLIC_EPISCIENCES_URL || 'https://www.episciences.org';

  // Fetch journal data
  let journal;
  try {
    if (rvcode) {
      journal = await getJournalByCode(rvcode);
    }
  } catch (error) {
    log.error(`Failed to fetch journal data for footer (${rvcode}):`, error);
  }

  // Extract journal-specific information
  const journalNotice = journal?.settings?.find(
    (s: any) => s.setting === 'contactJournalNotice'
  )?.value;
  const issn = journal?.settings?.find((s: any) => s.setting === 'ISSN')?.value;
  const contactEmail = `mailto:${rvcode}@episciences.org`;
  const rssUrl = '/feed/rss';
  const atomUrl = '/feed/atom';

  // Episciences links (language-aware)
  const docUrl =
    lang === 'fr'
      ? process.env.NEXT_PUBLIC_EPISCIENCES_DOCUMENTATION_PAGE_FR ||
        'https://doc.episciences.org/fr'
      : process.env.NEXT_PUBLIC_EPISCIENCES_DOCUMENTATION_PAGE || 'https://doc.episciences.org';
  const insightsUrl = INSIGHTS_URLS[lang] || INSIGHTS_URLS.en;
  const partnersUrl =
    lang === 'fr' ? `${episciencesUrl}/fr/partenaires` : `${episciencesUrl}/partners`;
  const legalTermsUrl =
    lang === 'fr'
      ? process.env.NEXT_PUBLIC_EPISCIENCES_LEGAL_TERMS_PAGE_FR ||
        `${episciencesUrl}/fr/mentions-legales`
      : process.env.NEXT_PUBLIC_EPISCIENCES_LEGAL_TERMS_PAGE || `${episciencesUrl}/legal-terms`;
  const privacyUrl =
    lang === 'fr'
      ? process.env.NEXT_PUBLIC_EPISCIENCES_LEGAL_PRIVACY_STATEMENT_PAGE_FR ||
        `${episciencesUrl}/fr/donnees-personnelles`
      : process.env.NEXT_PUBLIC_EPISCIENCES_LEGAL_PRIVACY_STATEMENT_PAGE ||
        `${episciencesUrl}/privacy-and-personal-data`;
  const termsOfUseUrl =
    lang === 'fr'
      ? process.env.NEXT_PUBLIC_EPISCIENCES_LEGAL_PRIVACY_TERMS_OF_USE_PAGE_FR ||
        `${episciencesUrl}/fr/cgu`
      : process.env.NEXT_PUBLIC_EPISCIENCES_LEGAL_PRIVACY_TERMS_OF_USE_PAGE ||
        `${episciencesUrl}/terms-of-use`;
  const publishingPolicyAnchor =
    lang === 'fr' ? `${PATHS.about}#politiques-de-publication` : `${PATHS.about}#publishing-policy`;

  // Load translations for the current language
  const translations = await getServerTranslations(lang);

  const footerLogoSrc = resolveFooterLogoSrc(rvcode, journal?.logo);

  return (
    <footer className="footer">
      {/* Journal section */}
      <div className="footer-journal">
        <div className="footer-journal-logo">
          <Link href={`/${lang}`} lang={lang}>
            <Image
              src={footerLogoSrc}
              alt={`${journal?.name || rvcode} logo`}
              // Intrinsic size hint (same box as the reduced header logo): gives the browser an
              // aspect ratio before the image loads; CSS max-width/max-height still bound it.
              width={160}
              height={38}
              loading="lazy"
              style={{ width: 'auto', height: 'auto' }}
              unoptimized
            />
          </Link>
        </div>
        <div className="footer-journal-links">
          <div className="footer-journal-links-journal">
            {journalNotice && (
              <>
                <Link
                  href={journalNotice}
                  prefetch={false}
                  target="_blank"
                  rel="noopener noreferrer"
                  lang={lang}
                >
                  {t('components.footer.links.notice', translations)}
                </Link>
                <div className="footer-journal-links-journal-divider">|</div>
              </>
            )}
            <Link
              href={contactEmail}
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              lang={lang}
            >
              {t('components.footer.links.contact', translations)}
            </Link>
            <div className="footer-journal-links-journal-divider">|</div>
            <Link href={publishingPolicyAnchor} prefetch={false} lang={lang}>
              {t('components.footer.links.publishingPolicy', translations)}
            </Link>
            <div className="footer-journal-links-journal-divider">|</div>
            <Link href={`/${lang}/${PATHS.credits}`} prefetch={false} lang={lang}>
              {t('components.footer.links.credits', translations)}
            </Link>
          </div>
          <div className="footer-journal-links-rss">
            {issn && (
              <>
                <div>{`eISSN ${issn}`}</div>
                <div className="footer-journal-links-rss-divider">|</div>
              </>
            )}
            <Link
              href={rssUrl}
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              lang={lang}
            >
              {t('components.footer.links.rss', translations)}
            </Link>
            <div className="footer-journal-links-rss-divider">|</div>
            <Link
              href={atomUrl}
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              lang={lang}
            >
              {t('components.footer.links.atom', translations)}
            </Link>
          </div>
        </div>
      </div>

      {/* Episciences section */}
      <div className="footer-episciences">
        <div className="footer-episciences-logo">
          <Link href={episciencesUrl} lang={lang}>
            <LogoSignIcon size={30} ariaLabel="Episciences" />
          </Link>
        </div>
        <div className="footer-episciences-links">
          <div className="footer-episciences-links-documentation">
            <Link
              href={docUrl}
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              lang={lang}
            >
              {t('components.footer.links.documentation', translations)}
            </Link>
            <div className="footer-episciences-links-documentation-divider">|</div>
            <Link
              href={insightsUrl}
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              title="Episciences Insights"
              lang={lang}
            >
              {t('components.footer.links.insights', translations)}
            </Link>
            <div className="footer-episciences-links-documentation-divider">|</div>
            <Link
              href={STATUS_URL}
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              title="Episciences Status"
              lang={lang}
            >
              {t('components.footer.links.status', translations)}
            </Link>
            <div className="footer-episciences-links-documentation-divider">|</div>
            <Link
              href={partnersUrl}
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              lang={lang}
            >
              {t('components.footer.links.acknowledgements', translations)}
            </Link>
          </div>
          <div className="footer-episciences-links-legal">
            <Link href={`/${lang}/accessibility`} prefetch={false} lang={lang}>
              {t('components.footer.links.accessibility', translations)}
            </Link>
            <div className="footer-episciences-links-legal-divider">|</div>
            <Link
              href={legalTermsUrl}
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              lang={lang}
            >
              {t('components.footer.links.legalMentions', translations)}
            </Link>
            <div className="footer-episciences-links-legal-divider">|</div>
            <Link
              href={privacyUrl}
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              lang={lang}
            >
              {t('components.footer.links.privacyStatement', translations)}
            </Link>
            <div className="footer-episciences-links-legal-divider">|</div>
            <Link
              href={termsOfUseUrl}
              prefetch={false}
              target="_blank"
              rel="noopener noreferrer"
              lang={lang}
            >
              {t('components.footer.links.termsOfUse', translations)}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
