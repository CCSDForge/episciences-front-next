import { mathJaxConfig, mathJaxSrc } from '@/config/mathjax';

let loading: Promise<void> | null = null;

/**
 * Downloads the MathJax script once per page lifetime and resolves when MathJax has started up.
 * Called lazily, only once some content actually contains math (see MathJaxProvider), so pages
 * without formulas never download the ~1.2 MB (uncompressed) script.
 */
export function loadMathJax(): Promise<void> {
  loading ??= new Promise<void>((resolve, reject) => {
    // MathJax reads its configuration from window.MathJax when the script starts.
    window.MathJax = structuredClone(mathJaxConfig) as MathJax; // window.MathJax is typed in global.d.ts
    const script = document.createElement('script');
    script.src = mathJaxSrc;
    script.async = true;
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => reject(new Error(`could not download ${mathJaxSrc}`)), {
      once: true,
    });
    document.head.appendChild(script);
  }).then(async () => {
    await window.MathJax?.startup?.promise;
  });
  return loading;
}

/** Test helper: forget the previous load so the next call injects a new script. */
export function resetMathJaxLoader(): void {
  loading = null;
}
