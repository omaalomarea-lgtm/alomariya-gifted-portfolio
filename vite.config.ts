import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/alomariya-gifted-portfolio/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
  },
});
