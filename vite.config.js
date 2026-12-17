import path from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { homecamApi } from './server/api.js';

const GO2RTC = 'http://127.0.0.1:1984';
// The last one is this computer's Tailscale address, which the phone uses (`tailscale serve` forwards it here).
const APP_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://100.115.201.42:5173'];

export default {
  plugins: [react(), tailwindcss(), homecamApi()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: {
    port: 5173,
    strictPort: true,
    host: '127.0.0.1',
    // Only the player and its socket are exposed; the rest of go2rtc's API can reveal camera passwords.
    proxy: {
      '^/go2rtc/(video-stream\\.js|video-rtc\\.js|api/ws)': {
        target: GO2RTC,
        ws: true,
        changeOrigin: true,
        rewrite: (url) => url.replace(/^\/go2rtc/, ''),
        configure(proxy) {
          // go2rtc refuses foreign origins. Vouch only for our own page.
          proxy.on('proxyReqWs', (proxyReq, req) => {
            if (APP_ORIGINS.includes(req.headers.origin)) proxyReq.setHeader('origin', GO2RTC);
          });
        }
      }
    }
  }
};
