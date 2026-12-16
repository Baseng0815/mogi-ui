import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Serves the mockup alone. It has no backend, and the build of the application does not contain it. */
export default defineConfig({
  root: 'mockup',
  cacheDir: '../node_modules/.vite-mockup',
  plugins: [react()],
  server: { port: 5174 },
})
