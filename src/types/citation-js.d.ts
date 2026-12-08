/**
 * Type declarations for @citation-js packages
 * These modules don't provide their own TypeScript definitions
 */

declare module '@citation-js/plugin-csl' {
  // CSL plugin - auto-registers when imported
  // No exports needed
}

declare module '@citation-js/core' {
  interface CslStyleRegister {
    has(name: string): boolean;
    add(name: string, xml: string): void;
  }

  export class Cite {
    constructor(data: any, options?: any);
    format(
      style: string,
      options?: {
        format?: string;
        template?: string;
        lang?: string;
      }
    ): string;
    data: any;
  }
  export const plugins: {
    config: {
      get(name: string):
        | {
            /** @citation-js/plugin-csl >= 0.9 */
            styles?: CslStyleRegister;
            /** @citation-js/plugin-csl < 0.9 */
            templates?: CslStyleRegister;
          }
        | undefined;
    };
  };
  export default Cite;
}
