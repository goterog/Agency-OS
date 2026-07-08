import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.js'],
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js'
  }
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
})
