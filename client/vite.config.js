import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // i18n-jsx переводит тексты на выбранный язык (папка src/i18n)
  plugins: [react({ jsxImportSource: 'i18n-jsx' })],
  resolve: { alias: { 'i18n-jsx': fileURLToPath(new URL('./src/i18n', import.meta.url)) } },
  // Запросы /api идут на backend
  server: { port: 5173, proxy: { '/api': 'http://localhost:5270' } }
})
