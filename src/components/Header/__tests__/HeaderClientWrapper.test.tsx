'use client';

import { render, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import HeaderClientWrapper from '../HeaderClientWrapper';

// Helper: ensure a <header class="header"> exists in the DOM and return it
function createHeaderElement(): HTMLElement {
  const header = document.createElement('header');
  header.className = 'header';
  document.body.appendChild(header);
  return header;
}

// Helper: set window.scrollY and dispatch a scroll event
function simulateScroll(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  window.dispatchEvent(new Event('scroll'));
}

describe('HeaderClientWrapper', () => {
  let header: HTMLElement;

  beforeEach(() => {
    header = createHeaderElement();
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  });

  afterEach(() => {
    document.body.removeChild(header);
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Basic rendering
  // ─────────────────────────────────────────────────────────────────────────
  describe('rendering', () => {
    it('renders its children', () => {
      const { getByText } = render(
        <HeaderClientWrapper>
          <span>Child content</span>
        </HeaderClientWrapper>
      );
      expect(getByText('Child content')).toBeInTheDocument();
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Scroll behaviour — threshold is 100px
  // ─────────────────────────────────────────────────────────────────────────
  describe('scroll behaviour', () => {
    it('does not add header-reduced initially (scroll at 0)', () => {
      render(
        <HeaderClientWrapper>
          <div />
        </HeaderClientWrapper>
      );
      expect(header.classList.contains('header-reduced')).toBe(false);
    });

    it.each([
      {
        description: 'adds header-reduced class when scrolled past 100px',
        scrollY: 150,
        expected: true,
      },
      {
        description:
          'does not add header-reduced class exactly at 100px (threshold is strictly greater)',
        scrollY: 100,
        expected: false,
      },
      { description: 'adds header-reduced at 101px', scrollY: 101, expected: true },
    ])('$description', ({ scrollY, expected }) => {
      render(
        <HeaderClientWrapper>
          <div />
        </HeaderClientWrapper>
      );
      act(() => simulateScroll(scrollY));
      expect(header.classList.contains('header-reduced')).toBe(expected);
    });

    it('removes header-reduced when scrolling back up below threshold', () => {
      render(
        <HeaderClientWrapper>
          <div />
        </HeaderClientWrapper>
      );
      act(() => simulateScroll(200));
      expect(header.classList.contains('header-reduced')).toBe(true);

      act(() => simulateScroll(50));
      expect(header.classList.contains('header-reduced')).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Cleanup
  // ─────────────────────────────────────────────────────────────────────────
  describe('cleanup', () => {
    it('removes the scroll event listener on unmount', () => {
      const { unmount } = render(
        <HeaderClientWrapper>
          <div />
        </HeaderClientWrapper>
      );
      unmount();
      // After unmount, scroll events should no longer update the header class
      act(() => simulateScroll(200));
      expect(header.classList.contains('header-reduced')).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // --header-height CSS variable (skip-link scroll offset)
  // ─────────────────────────────────────────────────────────────────────────
  describe('--header-height', () => {
    let observerCallback: ResizeObserverCallback | null;
    const observe = vi.fn();
    const disconnect = vi.fn();

    beforeEach(() => {
      observerCallback = null;
      observe.mockClear();
      disconnect.mockClear();
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            observerCallback = callback;
          }
          observe = observe;
          unobserve = vi.fn();
          disconnect = disconnect;
        }
      );
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      document.documentElement.style.removeProperty('--header-height');
    });

    function resizeHeaderTo(height: number) {
      Object.defineProperty(header, 'offsetHeight', { value: height, configurable: true });
      act(() => observerCallback?.([], {} as ResizeObserver));
    }

    it('observes the header and mirrors its height on the root element', () => {
      render(
        <HeaderClientWrapper>
          <div />
        </HeaderClientWrapper>
      );
      expect(observe).toHaveBeenCalledWith(header);

      resizeHeaderTo(285);
      expect(document.documentElement.style.getPropertyValue('--header-height')).toBe('285px');

      resizeHeaderTo(110);
      expect(document.documentElement.style.getPropertyValue('--header-height')).toBe('110px');
    });

    it('disconnects and falls back to the stylesheet value on unmount', () => {
      const { unmount } = render(
        <HeaderClientWrapper>
          <div />
        </HeaderClientWrapper>
      );
      resizeHeaderTo(180);
      unmount();

      expect(disconnect).toHaveBeenCalled();
      expect(document.documentElement.style.getPropertyValue('--header-height')).toBe('');
    });
  });
});
