import js from '@eslint/js'
import ts from 'typescript-eslint'
import vue from 'eslint-plugin-vue'

export default [
  { ignores: ['node_modules/**', '.nuxt/**', '.output/**', '.data/**', 'playwright-report/**', 'test-results/**'] },
  { files: ['**/*.{js,mjs,ts,vue}'], languageOptions: { parser: ts.parser, parserOptions: { sourceType: 'module', ecmaVersion: 'latest' } }, rules: { ...js.configs.recommended.rules, 'no-undef': 'off', 'no-unused-vars': 'off', 'no-empty': ['error', { allowEmptyCatch: true }] } },
  ...vue.configs['flat/essential'],
  { files: ['**/*.vue'], languageOptions: { parserOptions: { parser: ts.parser } }, rules: { 'vue/multi-word-component-names': 'off' } },
]
