import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { checkA11y } from '@/test-utils/axe-helper';
import Loader from '../Loader';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => (key === 'common.loading' ? 'Loading' : key) }),
}));

describe('Loader', () => {
  describe('Basic rendering', () => {
    it('renders the loader container', () => {
      const { container } = render(<Loader />);

      expect(container.firstChild).toHaveClass('loader');
    });

    it('renders an inline SVG spinner of 60px', () => {
      const { container } = render(<Loader />);

      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('width', '60');
      expect(svg).toHaveAttribute('height', '60');
    });

    it('rotates the wrapper, not the SVG (compositor-only animation)', () => {
      const { container } = render(<Loader />);

      expect(container.querySelector('svg')?.parentElement).toHaveClass('loader-spinner');
    });
  });

  describe('Color handling', () => {
    // The strokes follow currentColor, which Loader.scss sets to var(--primary), so the
    // spinner follows the journal theme from the very first render without any DOM read.
    it('draws the strokes with currentColor', () => {
      const { container } = render(<Loader />);

      const strokes = container.querySelectorAll('circle, path');
      expect(strokes).toHaveLength(2);
      strokes.forEach(stroke => expect(stroke).toHaveAttribute('stroke', 'currentColor'));
    });

    it('does not read the computed style of the document', () => {
      const getComputedStyleSpy = vi.spyOn(window, 'getComputedStyle');

      render(<Loader />);

      expect(getComputedStyleSpy).not.toHaveBeenCalledWith(document.documentElement);

      getComputedStyleSpy.mockRestore();
    });
  });

  describe('Accessibility', () => {
    it('should have no accessibility violations', async () => {
      const { container } = render(<Loader />);

      const results = await checkA11y(container);
      expect(results).toHaveNoViolations();
    });

    it('exposes a status announced with the translated loading text', () => {
      render(<Loader />);

      expect(screen.getByRole('status')).toHaveTextContent('Loading');
    });

    it('keeps the status and its text out of the rotating element', () => {
      const { container } = render(<Loader />);

      const spinner = container.querySelector('.loader-spinner');
      expect(screen.getByRole('status')).toHaveClass('loader');
      expect(spinner).not.toHaveTextContent('Loading');
    });

    it('hides the decorative SVG from assistive technologies', () => {
      const { container } = render(<Loader />);

      expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });
  });
});
