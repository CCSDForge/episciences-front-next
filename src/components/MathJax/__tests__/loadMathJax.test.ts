import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { loadMathJax, resetMathJaxLoader } from '../loadMathJax';
import { mathJaxSrc } from '@/config/mathjax';

// The test DOM does not download scripts (it fires `error` instead): capture the injected
// scripts without connecting them, and dispatch their load/error events by hand.
let appended: Node[] = [];
const injectedScripts = () =>
  appended.filter(
    (node): node is HTMLScriptElement =>
      node instanceof HTMLScriptElement && node.src === mathJaxSrc
  );

describe('loadMathJax', () => {
  beforeEach(() => {
    appended = [];
    vi.spyOn(document.head, 'appendChild').mockImplementation(<T extends Node>(node: T): T => {
      appended.push(node);
      return node;
    });
  });

  afterEach(() => {
    resetMathJaxLoader();
    delete window.MathJax;
    vi.restoreAllMocks();
  });

  it('sets the configuration on window.MathJax and injects one async script', () => {
    void loadMathJax();

    expect(window.MathJax).toMatchObject({ startup: { typeset: false } });
    const scripts = injectedScripts();
    expect(scripts).toHaveLength(1);
    expect(scripts[0].async).toBe(true);
  });

  it('downloads the script only once across calls', () => {
    const first = loadMathJax();
    const second = loadMathJax();

    expect(second).toBe(first);
    expect(injectedScripts()).toHaveLength(1);
  });

  it('resolves once the script has loaded and MathJax has started up', async () => {
    let finishStartup!: () => void;
    const promise = loadMathJax();
    window.MathJax = { startup: { promise: new Promise<void>(r => (finishStartup = r)) } };

    let settled = false;
    void promise.then(() => (settled = true));
    injectedScripts()[0].dispatchEvent(new Event('load'));
    await Promise.resolve();
    expect(settled).toBe(false);

    finishStartup();
    await promise;
    expect(settled).toBe(true);
  });

  it('rejects when the script fails to download', async () => {
    const promise = loadMathJax();
    injectedScripts()[0].dispatchEvent(new Event('error'));

    await expect(promise).rejects.toThrow(`could not download ${mathJaxSrc}`);
  });
});
