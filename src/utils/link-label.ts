/**
 * Accessible name of a link that opens a file (PDF, document...) in a new window.
 *
 * - starts with the visible text, so voice-control users can activate the link by saying
 *   what they see (WCAG 2.5.3 Label in Name);
 * - names what the file is about, so identical "PDF" links in a list can be told apart
 *   (WCAG 2.4.4 Link Purpose);
 * - warns that a new window opens (WCAG technique G201).
 *
 * @example getFileLinkLabel('Open PDF', 'Volume 5 - Category theory', '(new window)')
 *          // "Open PDF - Volume 5 - Category theory (new window)"
 */
export function getFileLinkLabel(
  visibleText: string,
  subject: string | undefined,
  newWindowNotice: string
): string {
  const trimmedSubject = subject?.trim();
  const name = trimmedSubject ? `${visibleText} - ${trimmedSubject}` : visibleText;
  return `${name} ${newWindowNotice}`;
}
