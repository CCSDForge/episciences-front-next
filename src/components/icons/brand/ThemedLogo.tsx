/**
 * Themed Logo Component
 *
 * Renders a light-background and a dark-background variant of the same logo and
 * shows only the one matching the active colour scheme (explicit `data-theme` or
 * the OS preference under "system"), resolved in CSS (see ThemedLogo.scss).
 * A `<picture>` with a `prefers-color-scheme` media query can't be used because
 * it ignores the explicit theme toggle. The hidden variant is `display: none`,
 * so it is removed from the accessibility tree and only one alt text is announced.
 * Without CSS (reader mode, text browsers) both images show and the alt text is
 * announced twice: accepted trade-off, since an empty alt on the dark variant
 * would leave dark-mode screen-reader users without an accessible name.
 *
 * Both variants are lazy (Next.js 16 guidance for light/dark image pairs): browsers
 * don't fetch a lazy image while it is `display: none`, so only the active variant is
 * downloaded on page load. `loading="eager"` or `preload` would download both on every
 * load. Trade-off: the other variant only starts downloading on theme toggle, so the
 * logo slot may stay empty for a moment then. Above the fold, pass
 * `fetchPriority="high"` to fetch the visible variant early; it has no effect on the
 * hidden one, which is never requested.
 *
 * Both files must share the same intrinsic aspect ratio so that swapping
 * variants on theme change causes no layout shift.
 */

import Image from 'next/image';
import './ThemedLogo.scss';

export interface ThemedLogoProps {
  readonly lightSrc: string;
  readonly darkSrc: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly className?: string;
  /** `high` for a logo above the fold. Applies to the visible variant only. */
  readonly fetchPriority?: 'high' | 'low' | 'auto';
}

export default function ThemedLogo({
  lightSrc,
  darkSrc,
  alt,
  width,
  height,
  className = '',
  fetchPriority,
}: ThemedLogoProps): React.JSX.Element {
  const extraClass = className ? ` ${className}` : '';

  return (
    <>
      <Image
        src={lightSrc}
        alt={alt}
        width={width}
        height={height}
        className={`themed-logo themed-logo--light${extraClass}`}
        loading="lazy"
        fetchPriority={fetchPriority}
        unoptimized // SVG doesn't benefit from optimization
      />
      <Image
        src={darkSrc}
        alt={alt}
        width={width}
        height={height}
        className={`themed-logo themed-logo--dark${extraClass}`}
        loading="lazy"
        fetchPriority={fetchPriority}
        unoptimized
      />
    </>
  );
}
