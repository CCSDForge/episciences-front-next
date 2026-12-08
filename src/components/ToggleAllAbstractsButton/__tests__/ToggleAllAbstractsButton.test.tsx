import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { checkA11y } from '@/test-utils/axe-helper';
import ToggleAllAbstractsButton from '../ToggleAllAbstractsButton';

const t = vi.fn((key: string) =>
  key === 'common.toggleAbstracts.showAll' ? 'Show all abstracts' : 'Hide all abstracts'
);

describe('ToggleAllAbstractsButton', () => {
  it('renders a native button labelled "Show all abstracts" when collapsed', () => {
    render(<ToggleAllAbstractsButton allOpened={false} onToggle={vi.fn()} t={t as any} />);
    const button = screen.getByRole('button', { name: 'Show all abstracts' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('renders "Hide all abstracts" when every abstract is open', () => {
    render(<ToggleAllAbstractsButton allOpened onToggle={vi.fn()} t={t as any} />);
    expect(screen.getByRole('button', { name: 'Hide all abstracts' })).toBeInTheDocument();
  });

  it('calls onToggle on click and on keyboard activation', async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(<ToggleAllAbstractsButton allOpened={false} onToggle={onToggle} t={t as any} />);

    await user.click(screen.getByRole('button'));
    screen.getByRole('button').focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onToggle).toHaveBeenCalledTimes(3);
  });

  it('keeps the page-specific class next to its own', () => {
    render(
      <ToggleAllAbstractsButton
        allOpened={false}
        onToggle={vi.fn()}
        t={t as any}
        className="page"
      />
    );
    expect(screen.getByRole('button')).toHaveClass('toggleAllAbstractsButton', 'page');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <ToggleAllAbstractsButton allOpened={false} onToggle={vi.fn()} t={t as any} />
    );
    expect(await checkA11y(container)).toHaveNoViolations();
  });
});
