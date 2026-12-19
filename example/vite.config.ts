import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const root = import.meta.dirname

export default defineConfig(({ command }) => ({
  // GitHub Pages 部署在 /pickology/ 子路径下，本地开发仍用根路径
  base: command === 'build' ? '/pickology/' : '/',
  plugins: [vue(), react({ include: /\.(tsx|jsx)$/ }), tailwindcss()],
  resolve: {
    alias: [
      { find: 'pickology/style.css', replacement: resolve(root, '../src/styles/index.css') },
      { find: 'pickology/vue', replacement: resolve(root, '../src/vue/index.ts') },
      { find: 'pickology/react', replacement: resolve(root, '../src/react/index.ts') },
      { find: 'pickology', replacement: resolve(root, '../src/index.ts') },
    ],
  },
  server: {
    port: 5173,
    host: true,
  },
}))
