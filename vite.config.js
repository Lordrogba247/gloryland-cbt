import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,          // listen on all network interfaces (0.0.0.0) so other devices can connect
    port: 5173,
    strictPort: true,
  },
})
