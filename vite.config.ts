import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// base './' permite publicar em subdiretório (GitHub Pages) ou abrir o build
// de forma flexível, sem depender de rotas do servidor.
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
