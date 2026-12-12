import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './',
  plugins: [vue()],
  resolve: {
    alias: {
      // 强制使用 ESM 构建，避免 UMD 默认导出在动态 import 下缺少 named export。
      'opentype.js': fileURLToPath(new URL('./node_modules/opentype.js/dist/opentype.mjs', import.meta.url)),
    },
  },
  build: {
    outDir: 'docs',
    // 字体、图标均放在 public/ 下按原文件名提供，不做内联。
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1500,
  },
})
