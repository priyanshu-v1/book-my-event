// Flat ESLint configuration for the Book My Event SPA.
//
// Type-aware linting is limited to the TypeScript sources so the config files at the package root are
// not pulled into a project, and `dist/` and `coverage/` are build output rather than hand-written
// code. The React plugins are added through their own presets, so the rule set — and the namespace
// their rules live in — stays owned by the plugins. JavaScript files, including this config itself,
// get the recommended JS rules and Node globals, as they do in the Vite template. Prettier owns
// formatting (root `.prettierrc` + `npm run format`), so `eslint-config-prettier` comes last to switch
// off every stylistic rule that would fight it.

import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'coverage/**'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      ...tseslint.configs.recommendedTypeChecked,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: globals.node,
    },
  },
  prettier,
);
