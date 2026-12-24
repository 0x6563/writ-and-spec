import tsParser from '@typescript-eslint/parser';
import stylistic from '@stylistic/eslint-plugin';


export default [
  {
    ignores: ['src/grammars/compiled.js']
  },
  {
    files: ['**/*.{ts,mts,cts}'],
    languageOptions: { parser: tsParser }
  },
  {
    plugins: {
      '@stylistic': stylistic
    },
    rules: {
      "nonblock-statement-body-position": ["error", "below"],
      "semi": ["error", "always"],
      "one-var": ["error", "never"],
      "func-style": ["error", "declaration"],
      "@stylistic/linebreak-style": ["error", "unix"]
    }
  }
];