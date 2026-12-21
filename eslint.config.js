import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

/**
 * Architectural boundaries are enforced by lint rules, not by convention:
 *  - shared/ and core/ must not depend on features/ or app/ (they are the bottom layers);
 *  - a feature may only use another feature through its public API (index.ts) - deep imports are forbidden;
 *  - features never import pages/ or the app composition root (except typed store hooks).
 */
const FEATURES = ['auth', 'cases', 'evidence', 'investigation', 'analytics', 'notifications', 'settings', 'explorer'];

const featureBoundaries = FEATURES.map((feature) => ({
  files: [`src/features/${feature}/**/*.{ts,tsx}`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: FEATURES.filter((f) => f !== feature).map((f) => `@/features/${f}/*`),
            message: 'Import other features only through their public API: "@/features/<name>".',
          },
          {
            group: FEATURES.filter((f) => f !== feature).map((f) => `@/features/${f}`),
            message:
              'Features are independent. Compose them in src/pages or wire them in src/app/listeners.ts instead.',
          },
          { group: ['@/pages', '@/pages/*'], message: 'Features must not depend on pages.' },
          {
            group: ['@/app/*', '!@/app/hooks', '!@/app/store'],
            message: 'Features may only use the typed hooks / RootState from the app layer.',
          },
        ],
      },
    ],
  },
}));

export default tseslint.config(
  { ignores: ['dist', 'dist-profile', 'node_modules', 'coverage', 'perf/reports', 'perf/.tmp'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}', 'src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@/features', '@/features/*'], message: 'Lower layers must not depend on features.' },
            { group: ['@/app', '@/app/*', '@/pages', '@/pages/*'], message: 'Lower layers must not depend on app/pages.' },
          ],
        },
      ],
    },
  },
  ...featureBoundaries,
  {
    files: ['**/*.test.{ts,tsx}', 'src/test/**'],
    rules: { 'no-restricted-imports': 'off', 'react-refresh/only-export-components': 'off' },
  },
);
