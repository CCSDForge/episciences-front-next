import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import NewWindowNotice from '../NewWindowNotice';

describe('NewWindowNotice', () => {
  it('renders visually hidden text', () => {
    const { container } = render(<NewWindowNotice label="(new window)" />);
    expect(container.querySelector('.sr-only')).toBeInTheDocument();
  });

  it('starts with a space so the link name is not glued to the visible text', () => {
    render(
      <a href="https://example.com" target="_blank" rel="noopener noreferrer">
        Sign in
        <NewWindowNotice label="(new window)" />
      </a>
    );
    expect(screen.getByRole('link', { name: 'Sign in (new window)' })).toBeInTheDocument();
    expect(screen.getByRole('link').textContent).toBe('Sign in (new window)');
  });
});
