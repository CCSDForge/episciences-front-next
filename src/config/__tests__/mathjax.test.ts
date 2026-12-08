import { describe, it, expect } from 'vitest';
import { containsMathDelimiters } from '../mathjax';

describe('containsMathDelimiters', () => {
  it.each([
    ['inline dollars', 'Let $x^2$ be a square'],
    ['display dollars', '$$\\sum_i x_i$$'],
    ['inline parentheses', 'Let \\(x\\) be'],
    ['display brackets', '\\[x = 1\\]'],
    ['environments', '\\begin{align}x &= 1\\end{align}'],
  ])('detects %s', (_label, text) => {
    expect(containsMathDelimiters(text)).toBe(true);
  });

  it.each([
    ['plain text', 'On the complexity of graph colouring'],
    ['a single dollar', 'Costs $5 per copy'],
    ['an empty pair of dollars', 'Empty $$ pair'],
    ['an empty string', ''],
    ['null', null],
    ['undefined', undefined],
  ])('ignores %s', (_label, text) => {
    expect(containsMathDelimiters(text)).toBe(false);
  });
});
