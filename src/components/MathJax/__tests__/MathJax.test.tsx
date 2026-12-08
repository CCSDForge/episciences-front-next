import { render, screen, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, it, expect, vi, afterEach } from 'vitest';
import MathJax from '../MathJax';
import { MathJaxProvider, MathJaxReadyContext } from '../MathJaxProvider';

const { loadMathJax } = vi.hoisted(() => ({ loadMathJax: vi.fn() }));

vi.mock('../loadMathJax', () => ({ loadMathJax }));

// MathJax components only typeset once MathJax has started up.
const renderReady = (ui: React.ReactElement) =>
  render(<MathJaxReadyContext value={true}>{ui}</MathJaxReadyContext>);

const mountedSpan = () => document.querySelector('[data-mathjax-state="mounted"]');
const mountedSpans = () => document.querySelectorAll('[data-mathjax-state="mounted"]');

// Typesetting runs on a promise queue: let it drain.
const flushTypesetting = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
  });

describe('MathJax', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as any).MathJax;
  });

  // ─────────────────────────────────────────────────────────────────────────
  // SSR — not-mounted state
  // ─────────────────────────────────────────────────────────────────────────
  describe('SSR (not-mounted) state', () => {
    it('renders with data-mathjax-state="not-mounted" during SSR', () => {
      const html = renderToString(<MathJax>E = mc²</MathJax>);
      expect(html).toContain('data-mathjax-state="not-mounted"');
    });

    it('does not render the mounted state during SSR', () => {
      const html = renderToString(<MathJax>formula</MathJax>);
      expect(html).not.toContain('data-mathjax-state="mounted"');
    });

    it('renders children in the not-mounted container', () => {
      const html = renderToString(<MathJax>E = mc²</MathJax>);
      expect(html).toContain('E = mc²');
    });

    it('renders the not-mounted span as a block', () => {
      const html = renderToString(<MathJax>content</MathJax>);
      expect(html).toContain('display:block');
    });

    it('keeps plain children outside of MathJaxProvider', () => {
      render(<MathJax>formula</MathJax>);
      expect(mountedSpan()).not.toBeInTheDocument();
      expect(screen.getByText('formula')).toBeInTheDocument();
    });

    it('uses "span" as default component for not-mounted state', () => {
      const html = renderToString(<MathJax>content</MathJax>);
      expect(html).toMatch(/^<span[^>]*data-mathjax-state="not-mounted"/);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // CSR — mounted state
  // ─────────────────────────────────────────────────────────────────────────
  describe('CSR (mounted) state', () => {
    it('renders with data-mathjax-state="mounted" after mount', () => {
      renderReady(<MathJax>E = mc²</MathJax>);
      expect(document.querySelector('[data-mathjax-state="mounted"]')).toBeInTheDocument();
    });

    it('does not show not-mounted state after mount', () => {
      renderReady(<MathJax>E = mc²</MathJax>);
      expect(document.querySelector('[data-mathjax-state="not-mounted"]')).not.toBeInTheDocument();
    });

    it('renders children in the mounted container', () => {
      renderReady(<MathJax>E = mc²</MathJax>);
      expect(mountedSpan()).toHaveTextContent('E = mc²');
    });

    it('passes className to the container', () => {
      renderReady(<MathJax className="my-class">formula</MathJax>);
      expect(mountedSpan()).toHaveClass('my-class');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Typesetting
  // ─────────────────────────────────────────────────────────────────────────
  describe('typesetting', () => {
    const installMathJax = () => {
      const typesetClear = vi.fn();
      const typesetPromise = vi.fn().mockResolvedValue(undefined);
      (window as any).MathJax = { typesetClear, typesetPromise };
      return { typesetClear, typesetPromise };
    };

    const readyTree = (ui: React.ReactElement) => (
      <MathJaxReadyContext value={true}>{ui}</MathJaxReadyContext>
    );

    it('typesets the container once MathJax is ready', async () => {
      const { typesetClear, typesetPromise } = installMathJax();

      renderReady(<MathJax>$x^2$</MathJax>);
      await flushTypesetting();

      expect(typesetClear).toHaveBeenCalledWith([mountedSpan()]);
      expect(typesetPromise).toHaveBeenCalledOnce();
      expect(typesetPromise).toHaveBeenCalledWith([mountedSpan()]);
    });

    it('does not typeset before MathJax is ready', async () => {
      const { typesetPromise } = installMathJax();

      render(<MathJax>$x^2$</MathJax>);
      await flushTypesetting();

      expect(typesetPromise).not.toHaveBeenCalled();
    });

    it('re-typesets when the children change', async () => {
      const { typesetPromise } = installMathJax();

      const { rerender } = renderReady(<MathJax>$x^2$</MathJax>);
      await flushTypesetting();
      rerender(readyTree(<MathJax>$y^2$</MathJax>));
      await flushTypesetting();

      expect(typesetPromise).toHaveBeenCalledTimes(2);
    });

    it('does not re-typeset a non-dynamic instance whose children are unchanged', async () => {
      const { typesetPromise } = installMathJax();

      const { rerender } = renderReady(<MathJax>$x^2$</MathJax>);
      await flushTypesetting();
      rerender(readyTree(<MathJax>$x^2$</MathJax>));
      await flushTypesetting();

      expect(typesetPromise).toHaveBeenCalledOnce();
    });

    it('re-typesets a dynamic instance on every render', async () => {
      const { typesetPromise } = installMathJax();

      const { rerender } = renderReady(<MathJax dynamic>$x^2$</MathJax>);
      await flushTypesetting();
      rerender(readyTree(<MathJax dynamic>$x^2$</MathJax>));
      await flushTypesetting();

      expect(typesetPromise).toHaveBeenCalledTimes(2);
    });

    it('skips an element unmounted before its turn instead of passing null to MathJax', async () => {
      const { typesetClear, typesetPromise } = installMathJax();

      const { unmount } = renderReady(<MathJax>$x^2$</MathJax>);
      unmount();
      await flushTypesetting();

      expect(typesetClear).not.toHaveBeenCalled();
      expect(typesetPromise).not.toHaveBeenCalled();
    });

    it('waits for the previous typesetting to finish before starting the next', async () => {
      const { typesetPromise } = installMathJax();
      let finishFirst!: () => void;
      typesetPromise.mockImplementationOnce(
        () => new Promise<void>(resolve => (finishFirst = resolve))
      );

      renderReady(
        <>
          <MathJax>$a$</MathJax>
          <MathJax>$b$</MathJax>
        </>
      );
      await flushTypesetting();
      expect(typesetPromise).toHaveBeenCalledOnce();

      finishFirst();
      await flushTypesetting();
      expect(typesetPromise).toHaveBeenCalledTimes(2);
    });

    it('logs a typesetting failure instead of rejecting', async () => {
      const { typesetPromise } = installMathJax();
      typesetPromise.mockRejectedValueOnce(new Error('bad TeX'));
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      renderReady(<MathJax>$a$</MathJax>);
      await flushTypesetting();

      expect(warn).toHaveBeenCalled();
    });

    it('does not typeset content without math delimiters', async () => {
      const { typesetPromise } = installMathJax();

      renderReady(<MathJax>Plain title costing $5</MathJax>);
      await flushTypesetting();

      expect(typesetPromise).not.toHaveBeenCalled();
    });

    it('does not throw when window.MathJax is undefined', async () => {
      expect(() => renderReady(<MathJax>$x^2$</MathJax>)).not.toThrow();
      await flushTypesetting();
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // MathJax loading — on demand, no typesetting before MathJax starts up
  // ─────────────────────────────────────────────────────────────────────────
  describe('loading MathJax on demand', () => {
    const deferredLoad = () => {
      let resolveLoad!: () => void;
      let rejectLoad!: (error: Error) => void;
      loadMathJax.mockReturnValue(
        new Promise<void>((resolve, reject) => {
          resolveLoad = resolve;
          rejectLoad = reject;
        })
      );
      return { resolveLoad: () => resolveLoad(), rejectLoad: (e: Error) => rejectLoad(e) };
    };

    const renderWithProvider = (children: React.ReactNode) =>
      render(<MathJaxProvider>{children}</MathJaxProvider>);

    afterEach(() => {
      loadMathJax.mockReset();
    });

    it('keeps plain children while the readiness context is false', () => {
      render(
        <MathJaxReadyContext value={false}>
          <MathJax>$x$</MathJax>
        </MathJaxReadyContext>
      );
      expect(mountedSpan()).not.toBeInTheDocument();
      expect(screen.getByText('$x$')).toBeInTheDocument();
    });

    it('does not load MathJax when no content contains math', async () => {
      deferredLoad();

      renderWithProvider(
        <>
          <MathJax>A plain title</MathJax>
          <MathJax>An abstract that costs $5</MathJax>
        </>
      );
      await act(async () => {});

      expect(loadMathJax).not.toHaveBeenCalled();
      expect(mountedSpan()).not.toBeInTheDocument();
    });

    it.each([
      ['inline dollars', 'Let $x^2$ be'],
      ['display dollars', '$$\\sum_i x_i$$'],
      ['inline parentheses', 'Let \\(x\\) be'],
      ['display brackets', '\\[x\\]'],
      ['environments', '\\begin{equation}x\\end{equation}'],
    ])('loads MathJax once content contains %s', async (_label, text) => {
      deferredLoad();

      renderWithProvider(<MathJax>{text}</MathJax>);
      await act(async () => {});

      expect(loadMathJax).toHaveBeenCalledOnce();
    });

    it('detects math in nested React children', async () => {
      deferredLoad();

      renderWithProvider(
        <MathJax>
          <em>Let</em> $x$
        </MathJax>
      );
      await act(async () => {});

      expect(loadMathJax).toHaveBeenCalledOnce();
    });

    it('loads MathJax once for all instances', async () => {
      deferredLoad();

      renderWithProvider(
        <>
          <MathJax>$a$</MathJax>
          <MathJax>$b$</MathJax>
          <MathJax>$c$</MathJax>
        </>
      );
      await act(async () => {});

      expect(loadMathJax).toHaveBeenCalledOnce();
    });

    it('keeps plain children until MathJax has started up', async () => {
      const { resolveLoad } = deferredLoad();

      renderWithProvider(<MathJax>$x$</MathJax>);

      await act(async () => {});
      expect(mountedSpan()).not.toBeInTheDocument();
      expect(screen.getByText('$x$')).toBeInTheDocument();

      await act(async () => {
        resolveLoad();
      });
      expect(mountedSpan()).toHaveTextContent('$x$');
    });

    it('marks instances mounted after startup immediately', async () => {
      const { resolveLoad } = deferredLoad();
      const Toggle = ({ show }: { show: boolean }) => (show ? <MathJax>second</MathJax> : null);

      const { rerender } = renderWithProvider(
        <>
          <MathJax>$x$</MathJax>
          <Toggle show={false} />
        </>
      );
      await act(async () => {
        resolveLoad();
      });

      rerender(
        <MathJaxProvider>
          <MathJax>$x$</MathJax>
          <Toggle show />
        </MathJaxProvider>
      );
      expect(mountedSpans()).toHaveLength(2);
    });

    it('does not update state when unmounted before MathJax starts up', async () => {
      const { resolveLoad } = deferredLoad();
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { unmount } = renderWithProvider(<MathJax>$x$</MathJax>);
      await act(async () => {});
      unmount();

      await act(async () => {
        resolveLoad();
      });
      expect(consoleError).not.toHaveBeenCalled();
    });

    it('stays on plain children and logs when MathJax fails to load', async () => {
      const { rejectLoad } = deferredLoad();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      renderWithProvider(<MathJax>$x$</MathJax>);
      await act(async () => {});
      await act(async () => {
        rejectLoad(new Error('network'));
      });

      expect(mountedSpan()).not.toBeInTheDocument();
      expect(screen.getByText('$x$')).toBeInTheDocument();
      expect(warn).toHaveBeenCalled();
    });

    it('tries again when new math content shows up after a failed load', async () => {
      const { rejectLoad } = deferredLoad();
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const Page = ({ text }: { text: string }) => <MathJax>{text}</MathJax>;

      const { rerender } = renderWithProvider(<Page text="$x$" />);
      await act(async () => {});
      await act(async () => {
        rejectLoad(new Error('network'));
      });
      expect(loadMathJax).toHaveBeenCalledOnce();

      const { resolveLoad } = deferredLoad();
      rerender(
        <MathJaxProvider>
          <Page text="$y$" />
        </MathJaxProvider>
      );
      await act(async () => {
        resolveLoad();
      });

      expect(loadMathJax).toHaveBeenCalledTimes(2);
      expect(mountedSpan()).toHaveTextContent('$y$');
    });
  });
});
