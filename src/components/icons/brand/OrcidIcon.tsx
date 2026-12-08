/**
 * ORCID Icon Component
 *
 * Renders the official ORCID iD icon (`public/icons/orcid.svg`, a < 1 KB vector file) as a
 * cacheable external image shared by every author entry on the page.
 *
 * @param size - Icon width in pixels (height auto-calculated)
 * @param className - Additional CSS classes
 * @param ariaLabel - Accessible label for screen readers
 */

import Image from 'next/image';

export interface OrcidIconProps {
  readonly size?: number;
  readonly className?: string;
  readonly ariaLabel?: string;
}

export default function OrcidIcon({
  size = 16,
  className = '',
  ariaLabel,
}: OrcidIconProps): React.JSX.Element {
  return (
    <Image
      src="/icons/orcid.svg"
      alt={ariaLabel || 'ORCID iD'}
      width={size}
      height={size} // Square icon
      className={className}
      unoptimized // SVG doesn't benefit from optimization
    />
  );
}
