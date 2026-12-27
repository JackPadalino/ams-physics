// Build settings: `npm run dev` while working, `npm run build` to make dist/, which is what gets published.
// Everything in public/ (the simulator) is copied as it is.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 8347,
    strictPort: true,
    // never hand these out, even on this computer
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/service-account*.json', '**/*-firebase-adminsdk-*.json', '**/roster*.json'] },
  },
  preview: { port: 8347, strictPort: true },
});
