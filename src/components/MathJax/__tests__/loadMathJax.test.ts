import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mathJaxSrc } from '@/config/mathjax';

// The test DOM does not download scripts (it fires `error` instead): capture the injected
// scripts without connecting them, and dispatch their load/error events by hand.
let appended: Node[] = [];
const injectedScripts = () =>
  appended.filter(
    (node): node is HTMLScriptElement =>
      node instanceof HTMLScriptElement && node.src === mathJaxSrc
  );

// The loader keeps its state at module level: each test imports a fresh copy of the module.
let loadMathJax: typeof import('../loadMathJax').loadMathJax;

describe('loadMathJax', () => {
  beforeEach(async () => {
    vi.resetModules();
    ({ loadMathJax } = await import('../loadMathJax'));
    appended = [];
    vi.spyOn(document.head, 'appendChild').mockImplementation(<T extends Node>(node: T): T => {
      appended.push(node);
      return node;
    });
  });

  afterEach(() => {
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

  it('removes the failed script and injects a new one on the next call', async () => {
    const removed = vi.spyOn(HTMLScriptElement.prototype, 'remove');
    const failed = loadMathJax();
    injectedScripts()[0].dispatchEvent(new Event('error'));
    await expect(failed).rejects.toThrow();
    expect(removed).toHaveBeenCalledOnce();

    const retry = loadMathJax();

    expect(retry).not.toBe(failed);
    expect(injectedScripts()).toHaveLength(2);
  });

  it('retries after MathJax fails to start up', async () => {
    const failed = loadMathJax();
    window.MathJax = { startup: { promise: Promise.reject(new Error('startup')) } };
    injectedScripts()[0].dispatchEvent(new Event('load'));
    await expect(failed).rejects.toThrow('startup');

    void loadMathJax();

    expect(injectedScripts()).toHaveLength(2);
  });
});
