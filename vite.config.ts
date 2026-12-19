import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    vue(),
    react({ include: /\.(tsx|jsx)$/ }),
    dts({
      processor: 'vue',
      tsconfigPath: './tsconfig.build.json',
      entryRoot: 'src',
      outDirs: 'dist',
    }),
  ],
  build: {
    target: 'es2022',
    cssCodeSplit: false,
    sourcemap: true,
    emptyOutDir: true,
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        vue: resolve(import.meta.dirname, 'src/vue/index.ts'),
        react: resolve(import.meta.dirname, 'src/react/index.ts'),
      },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
      cssFileName: 'pickology',
    },
    rollupOptions: {
      external: ['vue', 'react', 'react-dom', 'react/jsx-runtime'],
    },
  },
})
