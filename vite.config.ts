import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Изменения уровня не сбрасывают кеш движка.
          groups: [
            { name: 'three-core', test: /[/\\]three[/\\]build[/\\]three\.core\.js$/, priority: 2 },
            { name: 'three-webgl', test: /[/\\]three[/\\]build[/\\]three\.module\.js$/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  css: {
    modules: {
      // camelCase-доступ к классам: styles.myClass для .my-class
      localsConvention: 'camelCaseOnly',
      generateScopedName: '[name]__[local]__[hash:base64:5]',
    },
  },
})
