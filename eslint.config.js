const nextConfig = require('eslint-config-next');
const prettierConfig = require('eslint-config-prettier');

const nextJsxA11yConfig = nextConfig.find(config => config.plugins?.['jsx-a11y']);
if (!nextJsxA11yConfig) {
  throw new Error('eslint-config-next no longer registers the jsx-a11y plugin');
}

module.exports = [
  {
    // ESLint flat config does not read .gitignore: also skip local Yarn PnP leftovers
    // (.pnp.cjs, .yarn/) and other gitignored local tool/temp directories.
    ignores: [
      'coverage/**',
      '.next/**',
      'out/**',
      'build/**',
      'dist/**',
      '.vitest/**',
      'tmp/**',
      'external-assets/**',
      '.pnp.*',
      '.yarn/**',
      '.claude/**',
      '.gemini/**',
      '.agents/**',
      '.playwright-mcp/**',
      '.antigravitycli/**',
    ],
  },
  ...nextConfig,
  prettierConfig,
  {
    // Same files as the eslint-config-next object that registers the react, jsx-a11y and
    // @next/next plugins: without this, a file outside that glob (e.g. a .cjs file) gets these
    // rules without the plugins and ESLint aborts with "could not find plugin jsx-a11y".
    ...(nextJsxA11yConfig.files ? { files: nextJsxA11yConfig.files } : {}),
    rules: {
      '@next/next/no-img-element': 'off',
      'jsx-a11y/alt-text': ['error', { elements: ['img'], img: ['Image'] }],
      'jsx-a11y/aria-props': 'error',
      'jsx-a11y/aria-proptypes': 'error',
      'jsx-a11y/aria-unsupported-elements': 'error',
      'jsx-a11y/role-has-required-aria-props': 'error',
      'jsx-a11y/role-supports-aria-props': 'error',
      'jsx-a11y/label-has-associated-control': 'error',
      'jsx-a11y/no-static-element-interactions': 'warn',
      'jsx-a11y/click-events-have-key-events': 'warn',
      // The React Compiler readiness rules from eslint-plugin-react-hooks v7 (bundled with
      // eslint-config-next 16.3) are all clean and left at the severity the preset ships,
      // i.e. 'error'. Nothing to override here.
    },
  },
];
