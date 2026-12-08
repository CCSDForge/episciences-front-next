import { promises as fs } from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import { logger } from '@/lib/logger';

const log = logger.child({ service: 'server-i18n' });

export const defaultLanguage: string = process.env.NEXT_PUBLIC_JOURNAL_DEFAULT_LANGUAGE || 'en';

export const availableLanguages = process.env.NEXT_PUBLIC_JOURNAL_ACCEPTED_LANGUAGES
  ? process.env.NEXT_PUBLIC_JOURNAL_ACCEPTED_LANGUAGES.split(',')
  : ['en', 'fr'];

export type AvailableLanguage = (typeof availableLanguages)[number];

export type Translations = Record<string, any>;

/**
 * Load translations from the public/locales directory for server-side rendering
 * This function reads translation files at build time for static generation
 */
async function loadServerTranslations(locale: string = defaultLanguage): Promise<Translations> {
  try {
    const translationPath = path.join(
      process.cwd(),
      'public',
      'locales',
      locale,
      'translation.json'
    );
    const fileContents = await fs.readFile(translationPath, 'utf8');
    return JSON.parse(fileContents);
  } catch (error) {
    log.error(`Failed to load translations for locale ${locale}:`, error);
    // Fallback to default language if specified locale fails
    if (locale !== defaultLanguage) {
      try {
        const fallbackPath = path.join(
          process.cwd(),
          'public',
          'locales',
          defaultLanguage,
          'translation.json'
        );
        const fileContents = await fs.readFile(fallbackPath, 'utf8');
        return JSON.parse(fileContents);
      } catch (fallbackError) {
        log.error('Failed to load fallback translations:', fallbackError);
        return {};
      }
    }
    return {};
  }
}

/**
 * Per-request memoized translations loader. The layout, HeaderServer, FooterServer and the page
 * all ask for the same locale during one render: this is file I/O + JSON.parse, which Next.js'
 * fetch memoization does not cover, so React.cache() reads and parses the file once per request.
 */
const loadServerTranslationsCached = cache(loadServerTranslations);

// The default locale is applied before the cached call: React.cache() keys on the arguments as
// passed, so `getServerTranslations()` and `getServerTranslations('en')` share one entry.
export const getServerTranslations = (locale: string = defaultLanguage): Promise<Translations> =>
  loadServerTranslationsCached(locale);

/**
 * Get a translated string from the translations object
 * Supports nested keys using dot notation (e.g., 'pages.articleDetails.title')
 */
export function t(
  key: string,
  translations: Translations,
  params?: Record<string, string>
): string {
  const keys = key.split('.');
  let value: any = translations;

  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      log.warn(`Translation key not found: ${key}`);
      return key;
    }
  }

  if (typeof value !== 'string') {
    log.warn(`Translation key does not resolve to a string: ${key}`);
    return key;
  }

  // Replace parameters in the translation string (e.g., {{name}})
  if (params) {
    return value.replace(/\{\{(\w+)\}\}/g, (match: string, paramKey: string) => {
      return params[paramKey] || match;
    });
  }

  return value;
}
