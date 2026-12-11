// Flat ESLint configuration for the Book My Event API.
//
// Type-aware linting is limited to TypeScript files so that config files at the
// package root are not pulled into the type-checked project, and the generated
// Prisma client is skipped because it is build output, not hand-written code.
// Formatting rules are owned by Prettier (root `.prettierrc` +
// `npm run format`), so `eslint-config-prettier` comes last to switch off every
// stylistic rule that would fight it.

import prettier from 'eslint-config-prettier/flat';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'coverage/**', 'src/generated/**'] },
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // This package is a server: writing to stdout is how it reports progress.
      'no-console': 'off',
    },
  },
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: globals.node,
    },
  },
  prettier,
);
