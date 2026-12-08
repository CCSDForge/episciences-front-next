import { MATHJAX_URL } from '@/config/external-urls';

/**
 * MathJax 3 configuration, assigned to `window.MathJax` before the script loads.
 * Automatic typesetting at startup is disabled: MathJax components typeset their own content.
 */
export const mathJaxConfig = {
  startup: {
    typeset: false,
  },
  tex: {
    inlineMath: [
      ['$', '$'],
      ['\\(', '\\)'],
    ],
    displayMath: [
      ['$$', '$$'],
      ['\\[', '\\]'],
    ],
  },
};

export const mathJaxSrc = `${MATHJAX_URL}/3.2.2/es5/tex-mml-chtml.js`;

/**
 * Matches the TeX delimiters configured above: `$…$` (which also covers `$$…$$`), `\(`, `\[`,
 * and `\begin{…}` environments, which MathJax processes outside of delimiters by default.
 * A false positive (e.g. two prices in the same text) only loads MathJax for nothing; a false
 * negative would leave a formula untypeset, so the pattern stays deliberately broad.
 */
const MATH_DELIMITER_PATTERN = /\$[^$]+\$|\\\(|\\\[|\\begin\{/;

/** True when the text contains something MathJax would typeset. */
export function containsMathDelimiters(text: string | null | undefined): boolean {
  return !!text && MATH_DELIMITER_PATTERN.test(text);
}
