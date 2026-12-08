'use client';

import React, { createContext, useCallback, useEffect, useState } from 'react';
import { logger } from '@/lib/logger';
import { loadMathJax } from './loadMathJax';

const log = logger.child({ service: 'mathjax-provider' });

/**
 * True once the MathJax script is loaded and started up.
 *
 * Defaults to false: outside of MathJaxProvider there is no MathJax script to wait for,
 * so components keep plain text.
 */
export const MathJaxReadyContext = createContext(false);

/**
 * Asks the provider to load MathJax. MathJax components call it only when their content
 * contains math delimiters. Outside of MathJaxProvider it does nothing.
 */
export const MathJaxRequestContext = createContext<() => void>(() => {});

/**
 * Loads MathJax on demand, the first time a MathJax component reports math content, and
 * exposes its readiness to every MathJax component below. Pages without formulas never
 * download the MathJax script.
 */
export function MathJaxProvider({ children }: { children: React.ReactNode }) {
  const [requested, setRequested] = useState(false);
  const [ready, setReady] = useState(false);
  const request = useCallback(() => setRequested(true), []);

  useEffect(() => {
    if (!requested) return;
    let cancelled = false;

    loadMathJax()
      .then(() => {
        if (!cancelled) setReady(true);
      })
      // Components stay on plain text. Clearing the request lets the next component that
      // reports math (e.g. on the next page) try again: the provider lives in the root
      // layout and is not remounted by client-side navigation.
      .catch((error: unknown) => {
        log.warn('[MathJax] Failed to load:', error instanceof Error ? error.message : error);
        if (!cancelled) setRequested(false);
      });

    return () => {
      cancelled = true;
    };
  }, [requested]);

  return (
    <MathJaxRequestContext value={request}>
      <MathJaxReadyContext value={ready}>{children}</MathJaxReadyContext>
    </MathJaxRequestContext>
  );
}
