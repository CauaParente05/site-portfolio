import js from '@eslint/js';
import jsdoc from 'eslint-plugin-jsdoc';
import globals from 'globals';

export default [
  {
    ignores: [
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      '.playwright/**',
      'Certificados/**',
      'Imagens/**',
      'jogos/**',
      'midia/**',
      // Scripts legados da raiz — serão modularizados e cobertos pelo ESLint na Fase 1 (Task 1.4).
      'script.js',
      'projetos.js',
      'certificados.js',
      'demos.js',
      'animacoes.js',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
    },
    plugins: {
      jsdoc,
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-empty': 'error',
      'no-console': 'error',
      'jsdoc/require-jsdoc': [
        'error',
        {
          publicOnly: true,
          require: {
            FunctionDeclaration: true,
            FunctionExpression: true,
            ArrowFunctionExpression: true,
            ClassDeclaration: true,
            ClassExpression: true,
            MethodDefinition: true,
          },
        },
      ],
      'jsdoc/require-param': 'error',
      'jsdoc/require-returns': 'error',
    },
  },
  {
    files: ['scripts/**/*.mjs', 'scripts/**/*.js', 'tests/**/*.mjs', 'tests/**/*.js', '*.config.mjs'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
  {
    files: ['scripts/**/*.mjs', 'scripts/**/*.js', 'tests/**/*.mjs', 'tests/**/*.js'],
    rules: {
      'no-console': 'off',
    },
  },
  {
    files: ['js/**/*.js', 'js/**/*.mjs', 'dados/**/*.js', 'dados/**/*.mjs'],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
  },
];
