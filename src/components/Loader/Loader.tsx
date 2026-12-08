'use client';

import { useTranslation } from 'react-i18next';
import './Loader.scss';

/**
 * Page-level loading indicator.
 *
 * Lightweight inline SVG spinner (no runtime dependency): the SVG is static and its wrapper
 * rotates with a CSS `transform` animation, which runs on the compositor. The arc uses
 * `currentColor`, set to the journal `--primary` color in Loader.scss. Under
 * `prefers-reduced-motion`, the global rule in styles/accessibility.scss stops the rotation.
 */
export default function Loader(): React.JSX.Element {
  const { t } = useTranslation();
  return (
    // The status and its text sit on the static wrapper; only the decorative SVG rotates.
    <div className="loader" role="status">
      <span className="loader-spinner">
        <svg
          className="loader-spinner-svg"
          viewBox="0 0 40 40"
          width="60"
          height="60"
          aria-hidden="true"
          focusable="false"
        >
          <circle
            cx="20"
            cy="20"
            r="17"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="4"
          />
          <path
            d="M37 20A17 17 0 0 0 20 3"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  );
}
