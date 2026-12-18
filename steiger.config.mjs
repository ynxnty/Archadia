import fsd from '@feature-sliced/steiger-plugin'
import { defineConfig } from 'steiger'

export default defineConfig([
  ...fsd.configs.recommended,
  {
    ignores: ['design/**', 'e2e/**'],
  },
  {
    // #1 では ADR-0009 のスライスを骨組みとして先に用意し、実装は後続 Issue で追加する。
    // 未参照のスライスを許可し、スライスが実装されたらこの無効化を外す。
    rules: {
      'fsd/insignificant-slice': 'off',
    },
  },
  {
    // ADR-0009 の app/providers は TanStack Query などのプロバイダーを置くセグメント。
    files: ['./src/renderer/app/providers/**'],
    rules: {
      'fsd/segments-by-purpose': 'off',
    },
  },
])
