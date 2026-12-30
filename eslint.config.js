import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import nounsanitized from 'eslint-plugin-no-unsanitized';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    // Build output en dependencies nooit linten
    ignores: ['dist/**', 'dist-e2e/**', 'coverage/**', 'node_modules/**', 'public/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    plugins: {
      'no-unsanitized': nounsanitized,
    },
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        crypto: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        localStorage: 'readonly',
        location: 'readonly',
        navigator: 'readonly',
        history: 'readonly',
        URL: 'readonly',
        URLSearchParams: 'readonly',
        TextEncoder: 'readonly',
        Audio: 'readonly',
        Event: 'readonly',
        HTMLElement: 'readonly',
        HTMLInputElement: 'readonly',
        HTMLButtonElement: 'readonly',
      },
    },
    rules: {
      // Kern van item 2: geen ongesanitiseerde innerHTML/insertAdjacentHTML meer.
      // `el.innerHTML = ''` (leegmaken) blijft toegestaan.
      'no-unsanitized/property': 'error',
      'no-unsanitized/method': 'error',
      // Item 1-vangnet: non-null assertions (!) verbergen precies de bugs die
      // strict mode hoort te vangen. Waarschuwen, niet blokkeren, zodat de
      // bestaande code blijft bouwen maar nieuwe gevallen opvallen.
      '@typescript-eslint/no-non-null-assertion': 'warn',
    },
  },
  {
    // Een belofte zonder afhandeling faalt stil: de speler ziet niets en het spel blijft
    // hangen. Wacht erop, vang de fout op, of zet er bewust `void` voor. Deze regels
    // hebben de types nodig, dus elk bestand moet in tsconfig.json staan.
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
    },
  },
  {
    // Alles uit Firebase komt binnen als `any` en glipt dan ongecontroleerd door de code.
    // Geef het bij het lezen meteen een type (zie shared/js/sessiedata.ts).
    files: ['shared/**/*.ts', 'experiences/**/*.ts', 'host/**/*.ts', 'js/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
    },
  },
  {
    // Tests bouwen DOM-fixtures op via innerHTML; geen externe invoer, dus de
    // XSS-regel is hier niet relevant. Non-null assertions zijn in tests
    // idiomatisch: een ontbrekend element laat de test toch falen.
    files: ['tests/**/*.ts'],
    rules: {
      'no-unsanitized/property': 'off',
      'no-unsanitized/method': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      // Een mock die een belofte teruggeeft waar void verwacht wordt, is hier onschuldig.
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: false }],
    },
  },
  {
    // Scripts voor GitHub Actions draaien in Node, niet in de browser.
    files: ['scripts/**/*.ts'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly' } },
  },
  // Prettier als laatste: zet alle opmaak-regels uit zodat eslint en prettier
  // elkaar niet tegenspreken.
  prettier,
);
