import { describe, it, expect } from 'vitest';
import { getFileLinkLabel } from '../link-label';

describe('getFileLinkLabel', () => {
  it('starts with the visible text, then names the subject and the new window', () => {
    expect(getFileLinkLabel('Open PDF', 'On Graphs', '(new window)')).toBe(
      'Open PDF - On Graphs (new window)'
    );
  });

  it('omits an empty or blank subject', () => {
    expect(getFileLinkLabel('Download all articles', undefined, '(new window)')).toBe(
      'Download all articles (new window)'
    );
    expect(getFileLinkLabel('Open PDF', '   ', '(new window)')).toBe('Open PDF (new window)');
  });

  it('trims the subject', () => {
    expect(getFileLinkLabel('Open PDF', '  Editorial  ', '(new window)')).toBe(
      'Open PDF - Editorial (new window)'
    );
  });
});
