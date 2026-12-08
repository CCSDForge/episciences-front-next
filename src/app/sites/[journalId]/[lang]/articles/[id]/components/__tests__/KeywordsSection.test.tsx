import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import KeywordsSection from '../KeywordsSection';

describe('KeywordsSection', () => {
  it('returns null when keywordsData is null or undefined', () => {
    const { container: c1 } = render(<KeywordsSection keywordsData={null} currentLanguage="en" />);
    expect(c1).toBeEmptyDOMElement();

    const { container: c2 } = render(
      <KeywordsSection keywordsData={undefined} currentLanguage="en" />
    );
    expect(c2).toBeEmptyDOMElement();
  });

  it('returns null for an empty array', () => {
    const { container } = render(<KeywordsSection keywordsData={[]} currentLanguage="en" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders a flat list when keywordsData is a simple array', () => {
    const { container, getByText } = render(
      <KeywordsSection keywordsData={['graph theory', 'topology']} currentLanguage="en" />
    );

    expect(container.querySelector('ul.keywords-list')).toBeInTheDocument();
    expect(getByText('graph theory')).toBeInTheDocument();
    expect(getByText('topology')).toBeInTheDocument();
  });

  it('renders without a language badge when keywords resolve to a single language', () => {
    const { container, getByText } = render(
      <KeywordsSection keywordsData={{ en: ['alpha', 'beta'] }} currentLanguage="en" />
    );

    expect(container.querySelector('.keywords-multilingual')).not.toBeInTheDocument();
    const list = container.querySelector('ul.keywords-list')!;
    expect(list).toHaveAttribute('dir', 'ltr');
    expect(getByText('alpha')).toBeInTheDocument();
    expect(getByText('beta')).toBeInTheDocument();
  });

  it('groups keywords by language with badges and a separator between groups', () => {
    const { container, getByText } = render(
      <KeywordsSection keywordsData={{ en: ['alpha'], fr: ['bêta'] }} currentLanguage="en" />
    );

    expect(container.querySelector('.keywords-multilingual')).toBeInTheDocument();
    const groups = container.querySelectorAll('.language-group');
    expect(groups).toHaveLength(2);
    expect(container.querySelectorAll('.language-badge').length).toBe(2);
    expect(container.querySelectorAll('.language-separator').length).toBe(1);
    expect(getByText('alpha')).toBeInTheDocument();
    expect(getByText('bêta')).toBeInTheDocument();
  });

  it('renders untagged keywords alone as a flat list with automatic direction', () => {
    const { container, getByText } = render(
      <KeywordsSection keywordsData={{ customKey: ['solo keyword'] }} currentLanguage="en" />
    );

    expect(container.querySelector('.keywords-multilingual')).not.toBeInTheDocument();
    expect(container.querySelector('.language-badge')).not.toBeInTheDocument();
    expect(container.querySelector('ul.keywords-list')).toHaveAttribute('dir', 'auto');
    expect(getByText('solo keyword')).toBeInTheDocument();
  });

  describe('keywords without a declared language (numeric keys, e.g. HAL domains)', () => {
    // Shape returned by the API for paper 19491
    const halKeywords = {
      '0': '[SDV]Life Sciences [q-bio]',
      '1': '[SHS]Humanities and Social Sciences',
      en: ['Uncertainty', 'Qualitative research', 'Primary care'],
    };

    it.each(['en', 'fr'] as const)(
      'renders a single flat list without badge when currentLanguage is %s',
      lang => {
        const { container } = render(
          <KeywordsSection keywordsData={halKeywords} currentLanguage={lang} />
        );

        expect(container.querySelector('.keywords-multilingual')).not.toBeInTheDocument();
        expect(container.querySelector('.language-badge')).not.toBeInTheDocument();
        const lists = container.querySelectorAll('ul.keywords-list');
        expect(lists).toHaveLength(1);
        expect(lists[0]).toHaveAttribute('dir', 'ltr');
        expect(Array.from(container.querySelectorAll('li')).map(li => li.textContent)).toEqual([
          '[SDV]Life Sciences [q-bio]',
          '[SHS]Humanities and Social Sciences',
          'Uncertainty',
          'Qualitative research',
          'Primary care',
        ]);
      }
    );

    it('produces the same markup whatever the page language', () => {
      const { container: en } = render(
        <KeywordsSection keywordsData={halKeywords} currentLanguage="en" />
      );
      const { container: fr } = render(
        <KeywordsSection keywordsData={halKeywords} currentLanguage="fr" />
      );

      expect(fr.innerHTML).toBe(en.innerHTML);
    });

    it('does not attribute untagged keywords to the current language when it is also declared', () => {
      const { container } = render(
        <KeywordsSection keywordsData={{ '0': 'untagged', fr: ['mot-clé'] }} currentLanguage="fr" />
      );

      expect(container.querySelector('.language-badge')).not.toBeInTheDocument();
      expect(container.querySelectorAll('li')).toHaveLength(2);
    });

    it('deduplicates a keyword present both untagged and in the declared language', () => {
      const { getAllByText, container } = render(
        <KeywordsSection
          keywordsData={{ '0': 'shared', en: ['shared', 'other'] }}
          currentLanguage="fr"
        />
      );

      expect(getAllByText('shared')).toHaveLength(1);
      expect(container.querySelectorAll('li')).toHaveLength(2);
    });

    it('renders untagged keywords as a first group without badge when several languages are declared', () => {
      const { container, getByText } = render(
        <KeywordsSection
          keywordsData={{ '0': 'untagged', en: ['alpha'], fr: ['bêta'] }}
          currentLanguage="fr"
        />
      );

      const groups = container.querySelectorAll('.language-group');
      expect(groups).toHaveLength(3);
      expect(groups[0]).toHaveAttribute('dir', 'auto');
      expect(groups[0].querySelector('.language-badge')).not.toBeInTheDocument();
      expect(groups[0]).toHaveTextContent('untagged');
      expect(container.querySelectorAll('.language-badge')).toHaveLength(2);
      expect(container.querySelectorAll('.language-separator')).toHaveLength(2);
      expect(getByText('alpha')).toBeInTheDocument();
      expect(getByText('bêta')).toBeInTheDocument();
    });
  });

  it('deduplicates, trims and filters out non-string / blank values', () => {
    const { container, getAllByText } = render(
      <KeywordsSection
        keywordsData={{ en: ['dup', ' dup ', '   ', 42, null] }}
        currentLanguage="en"
      />
    );

    expect(getAllByText('dup')).toHaveLength(1);
    expect(container.querySelectorAll('li')).toHaveLength(1);
  });

  it('accepts a single string value (not wrapped in an array) per language key', () => {
    const { getByText } = render(
      <KeywordsSection keywordsData={{ en: 'lone keyword' }} currentLanguage="en" />
    );

    expect(getByText('lone keyword')).toBeInTheDocument();
  });

  it('returns null when the object has no extractable keywords', () => {
    const { container } = render(
      <KeywordsSection keywordsData={{ en: [], fr: [42, null] }} currentLanguage="en" />
    );

    expect(container).toBeEmptyDOMElement();
  });
});
