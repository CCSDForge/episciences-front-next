'use client';

import { useState, useEffect, useRef } from 'react';
import { logger } from '@/lib/logger';
import { useIsHydrated } from '@/hooks/useIsHydrated';

const log = logger.child({ service: 'pdf-proxy' });
import './PDFProxyIframe.scss';

// Slightly under the server timeout (30s) so the client shows a retry before
// the server returns a 504 (which would land as a blank iframe via onLoad).
const LOAD_TIMEOUT_MS = 25000;

// Start loading the PDF this far before the preview scrolls into view, so it is usually
// ready when the reader gets there while staying off the critical path of the first render.
const VIEWPORT_MARGIN = '600px';

interface PDFProxyIframeProps {
  readonly src: string;
  readonly title?: string;
  readonly height?: string;
  readonly className?: string;
}

type Status = 'loading' | 'loaded' | 'error';

export function PDFProxyIframe({
  src,
  title = 'PDF Preview',
  height = '600px',
  className = '',
}: PDFProxyIframeProps) {
  const [status, setStatus] = useState<Status>('loading');
  const [retryKey, setRetryKey] = useState(0);
  const [trackedSrc, setTrackedSrc] = useState(src);
  const isMounted = useIsHydrated();
  const [isNearViewport, setIsNearViewport] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The preview keeps loading without a click, but the iframe (PDF download + browser PDF
  // viewer) is only mounted once its container gets near the viewport. A container that is
  // already visible at hydration is reported right away; a collapsed section (display: none)
  // is reported when it is opened. Browsers without IntersectionObserver mount immediately.
  // The iframe itself is not `loading="lazy"`: the observer already defers it, and a browser
  // lazy-load threshold smaller than VIEWPORT_MARGIN would hold the request back while the
  // load timeout below is already running, ending in a false error state.
  const canObserve = typeof IntersectionObserver !== 'undefined';
  const hasSrc = !!src;
  const shouldMountIframe = isMounted && (isNearViewport || !canObserve);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !canObserve || isNearViewport) return;

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: VIEWPORT_MARGIN }
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, [canObserve, hasSrc, isNearViewport]);

  // Reset the status when the PDF URL changes, adjusting state during render rather than
  // in an effect (https://react.dev/learn/you-might-not-need-an-effect).
  if (trackedSrc !== src) {
    setTrackedSrc(src);
    setStatus('loading');
  }

  // Arm the load timeout for every (src, retry) attempt, once the iframe is mounted. The status
  // itself is reset by the block above and by the retry handler, so this effect never sets
  // state synchronously.
  useEffect(() => {
    if (!shouldMountIframe) return;
    timerRef.current = setTimeout(() => setStatus('error'), LOAD_TIMEOUT_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [src, retryKey, shouldMountIframe]);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleLoad = () => {
    clearTimer();
    setStatus('loaded');
  };

  const handleError = () => {
    clearTimer();
    log.error('[PDFProxyIframe] Failed to load:', src);
    setStatus('error');
  };

  if (!src) {
    return <div className="pdf-proxy-iframe-empty">No PDF URL provided</div>;
  }

  return (
    // The container reserves the final height before and after the iframe mounts: no CLS.
    <div
      ref={containerRef}
      className={`pdf-proxy-iframe-container ${className}`}
      style={{ height }}
    >
      {status === 'loading' && (
        <div className="pdf-proxy-iframe-loading">Loading PDF preview...</div>
      )}
      {status === 'error' && (
        <div className="pdf-proxy-iframe-error">
          <span>Failed to load PDF preview.</span>
          <button
            type="button"
            className="pdf-proxy-iframe-retry"
            onClick={() => {
              setRetryKey(k => k + 1);
              setStatus('loading');
            }}
          >
            Retry
          </button>
        </div>
      )}
      {shouldMountIframe && status !== 'error' && (
        <iframe
          key={`${src}-${retryKey}`}
          src={src}
          title={title}
          className="pdf-proxy-iframe"
          onLoad={handleLoad}
          onError={handleError}
          allow="fullscreen"
        />
      )}
    </div>
  );
}
