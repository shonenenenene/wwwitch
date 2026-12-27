import { defineConfig } from 'vite'
import { resumePlugin } from './resume/plugin.ts'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), resumePlugin()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Изменения уровня не сбрасывают кеш движка.
          groups: [
            // Keep the embedded atlases cacheable independently of game logic.
            { name: 'cabin-art', test: /[/\\]surfaces\.webp\?inline/ },
            { name: 'portraits', test: /\.jpg\?inline/ },
            { name: 'scene-runtime', includeDependenciesRecursively: false, test: /[/\\](?:@react-three[/\\]fiber|three-mesh-bvh|three[/\\]examples)[/\\]/ },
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
