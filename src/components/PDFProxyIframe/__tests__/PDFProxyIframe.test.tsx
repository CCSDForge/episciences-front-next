import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PDFProxyIframe } from '../PDFProxyIframe';

vi.mock('@/lib/logger', () => ({
  logger: { child: () => ({ error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }) },
}));

// Controllable IntersectionObserver: the test DOM's own never reports intersections.
const observers: MockIntersectionObserver[] = [];
class MockIntersectionObserver {
  readonly callback: IntersectionObserverCallback;
  readonly options?: IntersectionObserverInit;
  readonly targets: Element[] = [];
  disconnected = false;
  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.options = options;
    observers.push(this);
  }
  observe(target: Element) {
    this.targets.push(target);
  }
  disconnect() {
    this.disconnected = true;
  }
  unobserve() {}
  takeRecords() {
    return [];
  }
}

/** Reports the container as (not) intersecting the viewport, extended by the root margin. */
const reportIntersection = (isIntersecting: boolean) =>
  act(async () => {
    observers
      .filter(observer => !observer.disconnected)
      .forEach(observer =>
        observer.callback(
          observer.targets.map(target => ({
            isIntersecting,
            target,
          })) as IntersectionObserverEntry[],
          observer as unknown as IntersectionObserver
        )
      );
  });

describe('PDFProxyIframe', () => {
  beforeEach(() => {
    observers.length = 0;
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders a placeholder message when src is empty', () => {
    render(<PDFProxyIframe src="" />);
    expect(screen.getByText('No PDF URL provided')).toBeInTheDocument();
  });

  it('shows a loading state then renders the iframe once near the viewport', async () => {
    render(<PDFProxyIframe src="https://example.com/doc.pdf" title="My PDF" />);

    await act(async () => {});
    expect(screen.getByText('Loading PDF preview...')).toBeInTheDocument();
    await reportIntersection(true);

    const iframe = document.querySelector('iframe');
    expect(iframe).toBeInTheDocument();
    expect(iframe).toHaveAttribute('src', 'https://example.com/doc.pdf');
    expect(iframe).toHaveAttribute('title', 'My PDF');
  });

  it('applies the custom height and className to the container', async () => {
    const { container } = render(
      <PDFProxyIframe src="https://example.com/doc.pdf" height="400px" className="extra" />
    );
    await act(async () => {});

    const wrapper = container.querySelector('.pdf-proxy-iframe-container');
    expect(wrapper).toHaveClass('extra');
    expect(wrapper).toHaveStyle({ height: '400px' });
  });

  it('shows an error state with a retry button when loading times out', async () => {
    vi.useFakeTimers();
    try {
      render(<PDFProxyIframe src="https://example.com/doc.pdf" />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      await reportIntersection(true);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(25000);
      });

      expect(screen.getByText('Failed to load PDF preview.')).toBeInTheDocument();
      const retryButton = screen.getByRole('button', { name: 'Retry' });

      await act(async () => {
        fireEvent.click(retryButton);
        await vi.advanceTimersByTimeAsync(0);
      });

      expect(document.querySelector('iframe')).toBeInTheDocument();
      expect(screen.queryByText('Failed to load PDF preview.')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('hides the loading indicator once the iframe reports load', async () => {
    render(<PDFProxyIframe src="https://example.com/doc.pdf" />);
    await act(async () => {});
    await reportIntersection(true);

    const iframe = document.querySelector('iframe')!;
    await act(async () => {
      fireEvent.load(iframe);
    });

    expect(screen.queryByText('Loading PDF preview...')).not.toBeInTheDocument();
  });

  describe('deferred mount near the viewport', () => {
    it('observes the container with a generous root margin', async () => {
      const { container } = render(<PDFProxyIframe src="https://example.com/doc.pdf" />);
      await act(async () => {});

      expect(observers).toHaveLength(1);
      expect(observers[0].options?.rootMargin).toBe('600px');
      expect(observers[0].targets).toEqual([
        container.querySelector('.pdf-proxy-iframe-container'),
      ]);
    });

    it('does not mount the iframe while the preview is far from the viewport', async () => {
      render(<PDFProxyIframe src="https://example.com/doc.pdf" />);
      await act(async () => {});
      await reportIntersection(false);

      expect(document.querySelector('iframe')).not.toBeInTheDocument();
      expect(screen.getByText('Loading PDF preview...')).toBeInTheDocument();
    });

    it('does not arm the load timeout before the iframe is mounted', async () => {
      vi.useFakeTimers();
      try {
        render(<PDFProxyIframe src="https://example.com/doc.pdf" />);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(30000);
        });

        expect(screen.queryByText('Failed to load PDF preview.')).not.toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });

    it('keeps the iframe mounted and stops observing once it was near the viewport', async () => {
      render(<PDFProxyIframe src="https://example.com/doc.pdf" />);
      await act(async () => {});
      await reportIntersection(true);

      expect(observers[0].disconnected).toBe(true);
      await reportIntersection(false);
      expect(document.querySelector('iframe')).toBeInTheDocument();
    });

    it('reserves the same height before and after the iframe mounts', async () => {
      const { container } = render(
        <PDFProxyIframe src="https://example.com/doc.pdf" height="600px" />
      );
      await act(async () => {});
      const wrapper = container.querySelector('.pdf-proxy-iframe-container');
      expect(wrapper).toHaveStyle({ height: '600px' });

      await reportIntersection(true);
      expect(wrapper).toHaveStyle({ height: '600px' });
    });

    it('does not lazy-load the iframe once mounted, so the load timeout matches the request', async () => {
      render(<PDFProxyIframe src="https://example.com/doc.pdf" />);
      await act(async () => {});
      await reportIntersection(true);

      expect(document.querySelector('iframe')).not.toHaveAttribute('loading');
    });

    it('does not observe again once the preview has been near the viewport', async () => {
      const { rerender } = render(<PDFProxyIframe src="https://example.com/doc.pdf" />);
      await act(async () => {});
      await reportIntersection(true);
      expect(observers).toHaveLength(1);

      rerender(<PDFProxyIframe src="" />);
      await act(async () => {});
      rerender(<PDFProxyIframe src="https://example.com/other.pdf" />);
      await act(async () => {});

      expect(observers).toHaveLength(1);
      expect(document.querySelector('iframe')).toHaveAttribute(
        'src',
        'https://example.com/other.pdf'
      );
    });

    it('mounts the iframe right away without IntersectionObserver support', async () => {
      vi.stubGlobal('IntersectionObserver', undefined);

      render(<PDFProxyIframe src="https://example.com/doc.pdf" />);
      await act(async () => {});

      expect(document.querySelector('iframe')).toBeInTheDocument();
    });
  });
});
