import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const root = import.meta.dirname

export default defineConfig(({ command }) => ({
  // GitHub Pages 部署在 /pickology/ 子路径下，本地开发仍用根路径
  base: command === 'build' ? '/pickology/' : '/',
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: [
      { find: 'pickology/style.css', replacement: resolve(root, '../src/styles/index.css') },
      { find: 'pickology/vue', replacement: resolve(root, '../src/vue/index.ts') },
      { find: 'pickology', replacement: resolve(root, '../src/index.ts') },
    ],
  },
  server: {
    port: 5173,
    host: true,
  },
}))
