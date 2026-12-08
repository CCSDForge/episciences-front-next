import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useAbstractsToggle } from '../useAbstractsToggle';

const t = vi.fn((key: string) => key);
const setup = () => renderHook(() => useAbstractsToggle(t as any));

describe('useAbstractsToggle', () => {
  it('starts with every abstract collapsed and no announcement', () => {
    const { result } = setup();
    expect(result.current.allOpened).toBe(false);
    expect(result.current.isOpened(1)).toBe(false);
    expect(result.current.announcement).toBe('');
  });

  it('toggles a single abstract', () => {
    const { result } = setup();
    act(() => result.current.toggle(1));
    expect(result.current.isOpened(1)).toBe(true);
    expect(result.current.isOpened(2)).toBe(false);
    act(() => result.current.toggle(1));
    expect(result.current.isOpened(1)).toBe(false);
  });

  it('ignores missing ids', () => {
    const { result } = setup();
    act(() => result.current.toggle(undefined));
    act(() => result.current.toggle(0));
    expect(result.current.isOpened(undefined)).toBe(false);
    expect(result.current.isOpened(0)).toBe(false);
  });

  it('opens every abstract, including ids never seen before, and announces it', () => {
    const { result } = setup();
    act(() => result.current.toggleAll());
    expect(result.current.allOpened).toBe(true);
    expect(result.current.isOpened(1)).toBe(true);
    expect(result.current.isOpened(999)).toBe(true);
    expect(result.current.announcement).toBe('common.toggleAbstracts.allExpanded');
  });

  it('lets a single abstract be closed after "show all"', () => {
    const { result } = setup();
    act(() => result.current.toggleAll());
    act(() => result.current.toggle(2));
    expect(result.current.isOpened(1)).toBe(true);
    expect(result.current.isOpened(2)).toBe(false);
  });

  it('resets individual toggles when hiding or showing all', () => {
    const { result } = setup();
    act(() => result.current.toggle(1));
    act(() => result.current.toggleAll());
    expect(result.current.isOpened(1)).toBe(true);
    act(() => result.current.toggleAll());
    expect(result.current.allOpened).toBe(false);
    expect(result.current.isOpened(1)).toBe(false);
    expect(result.current.announcement).toBe('common.toggleAbstracts.allCollapsed');
  });
});
