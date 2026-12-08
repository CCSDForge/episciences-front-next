'use client';

import { AvailableLanguage } from '@/utils/i18n';
import { getTextDirection, getLanguageLabel } from '@/utils/rtl-languages';

// Language code keys: "en", "fra", "pt-BR"
const LANGUAGE_CODE_PATTERN = /^[a-z]{2,3}(-[A-Z]{2})?$/;
const UNTAGGED_GROUP_KEY = '__untagged__';

interface KeywordsSectionProps {
  readonly keywordsData: any;
  readonly currentLanguage: AvailableLanguage;
}

export default function KeywordsSection({
  keywordsData,
  currentLanguage,
}: KeywordsSectionProps): React.JSX.Element | null {
  if (!keywordsData) {
    return null;
  }

  // If keywordsData is a simple array (no language separation)
  if (Array.isArray(keywordsData)) {
    if (keywordsData.length === 0) {
      return null;
    }

    return (
      <ul className="keywords-list">
        {keywordsData.map((keyword: string) => (
          <li className="articleDetails-content-article-section-content-keywords-tag" key={keyword}>
            {keyword}
          </li>
        ))}
      </ul>
    );
  }

  // If keywordsData is an object (possibly multilingual).
  // Keys that are language codes ("en", "fr", "pt-BR") group keywords by language.
  // Any other key (e.g. numeric indexes "0", "1" for HAL domains) carries keywords
  // with no declared language: they are kept apart instead of being attributed to
  // the UI language, so the rendering does not depend on the page language.
  const keywordsMap: Map<string, Set<string>> = new Map();
  const untaggedKeywords: Set<string> = new Set();

  Object.entries(keywordsData).forEach(([key, values]) => {
    const isLanguageCode = LANGUAGE_CODE_PATTERN.test(key);
    let keywordSet = untaggedKeywords;

    if (isLanguageCode) {
      if (!keywordsMap.has(key)) {
        keywordsMap.set(key, new Set());
      }
      keywordSet = keywordsMap.get(key)!;
    }

    // Add keywords to the Set (automatically deduplicates)
    if (Array.isArray(values)) {
      values.forEach(keyword => {
        if (typeof keyword === 'string' && keyword.trim()) {
          keywordSet.add(keyword.trim());
        }
      });
    } else if (typeof values === 'string' && values.trim()) {
      keywordSet.add(values.trim());
    }
  });

  const keywordsByLanguage: Array<{ lang: string; keywords: string[] }> = [];
  keywordsMap.forEach((keywordSet, lang) => {
    if (keywordSet.size > 0) {
      keywordsByLanguage.push({ lang, keywords: Array.from(keywordSet) });
    }
  });
  const untagged = Array.from(untaggedKeywords);

  // If no keywords were extracted, return null
  if (keywordsByLanguage.length === 0 && untagged.length === 0) {
    return null;
  }

  // At most one declared language: a single flat list, no language badge.
  // Untagged keywords come first, then the declared-language ones (duplicates removed).
  if (keywordsByLanguage.length <= 1) {
    const declared = keywordsByLanguage[0];
    const keywords = Array.from(new Set([...untagged, ...(declared?.keywords ?? [])]));
    const direction = declared ? getTextDirection(declared.lang) : 'auto';

    return (
      <ul className="keywords-list" dir={direction}>
        {keywords.map((keyword: string) => (
          <li className="articleDetails-content-article-section-content-keywords-tag" key={keyword}>
            {keyword}
          </li>
        ))}
      </ul>
    );
  }

  // Several declared languages: one group per language with a badge.
  // Untagged keywords get their own group, without a badge, rendered first.
  const groups: Array<{ key: string; lang: string | null; keywords: string[] }> = [
    ...(untagged.length > 0 ? [{ key: UNTAGGED_GROUP_KEY, lang: null, keywords: untagged }] : []),
    ...keywordsByLanguage.map(({ lang, keywords }) => ({ key: lang, lang, keywords })),
  ];

  return (
    <div className="keywords-multilingual">
      {groups.map(({ key, lang, keywords }, groupIndex) => {
        const direction = lang ? getTextDirection(lang) : 'auto';

        return (
          <div key={key} className="language-group" dir={direction}>
            {lang && (
              <div className="language-badge">{getLanguageLabel(lang, currentLanguage)}</div>
            )}
            <ul className="keywords-list">
              {keywords.map((keyword: string) => (
                <li
                  className="articleDetails-content-article-section-content-keywords-tag"
                  key={keyword}
                >
                  {keyword}
                </li>
              ))}
            </ul>
            {groupIndex < groups.length - 1 && <div className="language-separator" />}
          </div>
        );
      })}
    </div>
  );
}
