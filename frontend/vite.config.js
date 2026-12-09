import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const backendTarget = process.env.VITE_BACKEND_URL || 'http://localhost:8080'
const backendOrigin = new URL(backendTarget).origin

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: backendTarget,
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            if (proxyReq.getHeader('origin')) {
              proxyReq.setHeader('origin', backendOrigin);
            }
          });
        },
      },
      '/h2-console': {
        target: backendTarget,
        changeOrigin: true,
      },
      '/swagger-ui': {
        target: backendTarget,
        changeOrigin: true,
      },
      '/v3/api-docs': {
        target: backendTarget,
        changeOrigin: true,
      },
    },
  },
})
