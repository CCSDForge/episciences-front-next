import { Metadata } from 'next';
import { ReactNode } from 'react';
import { getLanguageFromParams, acceptedLanguages } from '@/utils/language-utils';
import HeaderServer from '@/components/Header/HeaderServer';
import HeaderClientWrapper from '@/components/Header/HeaderClientWrapper';
import FooterServer from '@/components/Footer/FooterServer';
import ToastContainerWrapper from '@/components/ToastContainerWrapper/ToastContainerWrapper';
import ClientProviders from '@/components/ClientProviders/ClientProviders';
import { fetchVolumes } from '@/services/volume';
import { getJournalByCode } from '@/services/journal';
import { getServerTranslations } from '@/utils/server-i18n';
import { getPublicJournalConfig } from '@/utils/env-loader';
import { getFilteredJournals } from '@/utils/journal-filter';
import { AvailableLanguage } from '@/utils/i18n';
import { logger } from '@/lib/logger';

// NOTE: No global revalidate defined here
// Each child page defines its own ISR strategy based on content update frequency
// See docs/ISR_STRATEGY.md for details

export async function generateMetadata(props: {
  params: Promise<{ journalId: string; lang: string }>;
}): Promise<Metadata> {
  const { journalId, lang } = await props.params;
  const journal = await getJournalByCode(journalId).catch(() => null);
  const journalTitle =
    journal?.title?.[lang as AvailableLanguage] ?? journal?.name ?? 'Episciences';
  return {
    title: {
      template: `%s | ${journalTitle}`,
      default: journalTitle,
    },
  };
}

export async function generateStaticParams() {
  const journals = getFilteredJournals();
  const params: { journalId: string; lang: string }[] = [];

  for (const journalId of journals) {
    for (const lang of acceptedLanguages) {
      params.push({ journalId, lang });
    }
  }

  return params;
}

interface LanguageLayoutProps {
  readonly children: ReactNode;
  readonly params: Promise<{ lang: string; journalId: string }>;
}

/**
 * Layout for handling language-prefixed routes in a multi-tenant setup
 */
export default async function LanguageLayout(props: LanguageLayoutProps) {
  const params = await props.params;

  const { children } = props;

  // Extract and validate language from params
  const lang = getLanguageFromParams(params);
  const { journalId } = params;

  // Preload journal, latest volume and translations server-side.
  // Each preload is settled independently: a failing journal or volumes API call must not
  // drop the translations, otherwise every client component would render raw i18n keys.
  const journalConfig = getPublicJournalConfig(journalId);

  const [volumesResult, journalResult, translationsResult] = await Promise.allSettled([
    fetchVolumes({
      rvcode: journalId,
      language: lang,
      page: 1,
      itemsPerPage: 1,
      types: [],
      years: [],
    }),
    getJournalByCode(journalId),
    getServerTranslations(lang),
  ]);

  const initialVolume =
    volumesResult.status === 'fulfilled' ? (volumesResult.value?.data?.[0] ?? null) : null;
  const initialJournal =
    journalResult.status === 'fulfilled' ? (journalResult.value ?? null) : null;
  const translations =
    translationsResult.status === 'fulfilled' ? (translationsResult.value ?? {}) : {};

  for (const [name, result] of [
    ['volumes', volumesResult],
    ['journal', journalResult],
    ['translations', translationsResult],
  ] as const) {
    if (result.status === 'rejected') {
      logger.error(
        `Error preloading ${name} for journal ${journalId} in LanguageLayout:`,
        result.reason
      );
    }
  }

  return (
    <ClientProviders
      initialVolume={initialVolume}
      initialJournal={initialJournal}
      initialLanguage={lang}
      journalId={journalId}
      translations={translations}
      apiEndpoint="/api/proxy"
      journalConfig={journalConfig}
    >
      <ToastContainerWrapper />
      {/* Header with scroll behavior */}
      <HeaderClientWrapper>
        <HeaderServer lang={lang} journalId={journalId} />
      </HeaderClientWrapper>
      {/* Server-rendered content - visible in static HTML.
          Target of the "skip to main content" link (tabIndex -1 lets it receive focus). Kept a
          <div>: pages render their own <main> landmark, which must not be nested. */}
      <div id="main-content" className="main-content" tabIndex={-1}>
        {children}
      </div>
      <FooterServer lang={lang} journalId={journalId} />
    </ClientProviders>
  );
}
