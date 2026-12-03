export const defaultLanguage: string = process.env.NEXT_PUBLIC_JOURNAL_DEFAULT_LANGUAGE || 'en';

// All interface languages the platform supports (superset for i18next config)
export const allSupportedLanguages: string[] = ['en', 'fr', 'es'];

export const availableLanguages = process.env.NEXT_PUBLIC_JOURNAL_ACCEPTED_LANGUAGES
  ? process.env.NEXT_PUBLIC_JOURNAL_ACCEPTED_LANGUAGES.split(',')
  : ['en', 'fr'];

export type AvailableLanguage = (typeof availableLanguages)[number];
