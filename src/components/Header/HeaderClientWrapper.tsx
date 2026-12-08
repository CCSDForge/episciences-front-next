'use client';

import { useEffect, useState } from 'react';

interface HeaderClientWrapperProps {
  readonly children: React.ReactNode;
}

/**
 * Client wrapper that adds scroll behavior to the header
 * This component adds the "header-reduced" class when scrolling down
 */
export default function HeaderClientWrapper({
  children,
}: HeaderClientWrapperProps): React.JSX.Element {
  const [isReduced, setIsReduced] = useState(false);
  const reducedScrollPosition = 100;

  useEffect(() => {
    const handleScroll = () => {
      const position = window.scrollY;
      setIsReduced(position > reducedScrollPosition);
    };

    // Check initial scroll position
    handleScroll();

    // Passive: the handler never calls preventDefault, so scrolling is not blocked on it.
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Expose the live header height as --header-height (used as scroll-margin-top by the skip-link
  // target) so jumps land below the fixed header, whether full or reduced. The SSR fallback values
  // live in styles/layout.scss. ResizeObserver fires once on observe, then on each size change.
  useEffect(() => {
    const header = document.querySelector<HTMLElement>('header.header');
    if (!header || typeof ResizeObserver === 'undefined') return;

    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty('--header-height', `${header.offsetHeight}px`);
    });
    observer.observe(header);

    return () => {
      observer.disconnect();
      root.style.removeProperty('--header-height');
    };
  }, []);

  useEffect(() => {
    // Apply the class to the header element
    const header = document.querySelector('header.header');
    if (header) {
      if (isReduced) {
        header.classList.add('header-reduced');
      } else {
        header.classList.remove('header-reduced');
      }
    }
  }, [isReduced]);

  return <>{children}</>;
}
