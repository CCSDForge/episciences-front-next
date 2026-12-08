import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/**
 * The client i18next instance only loads the current language (see ClientProviders),
 * so `fallbackLng` never applies: a key missing from one locale renders as a raw key.
 * Every locale must therefore expose exactly the same set of keys.
 */
const LOCALES_DIR = path.join(process.cwd(), 'public', 'locales');

function flattenKeys(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return [prefix];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key)
  );
}

function loadKeys(locale: string): Set<string> {
  const file = path.join(LOCALES_DIR, locale, 'translation.json');
  return new Set(flattenKeys(JSON.parse(readFileSync(file, 'utf8'))));
}

const locales = readdirSync(LOCALES_DIR, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name);
const referenceLocale = 'en';
const referenceKeys = loadKeys(referenceLocale);

describe('locale files parity', () => {
  it('finds the reference locale and at least one other locale', () => {
    expect(locales).toContain(referenceLocale);
    expect(locales.length).toBeGreaterThan(1);
  });

  it.each(locales.filter(locale => locale !== referenceLocale))(
    '%s has exactly the same keys as en',
    locale => {
      const keys = loadKeys(locale);
      const missing = [...referenceKeys].filter(key => !keys.has(key));
      const extra = [...keys].filter(key => !referenceKeys.has(key));

      expect({ missing, extra }).toEqual({ missing: [], extra: [] });
    }
  );
});
