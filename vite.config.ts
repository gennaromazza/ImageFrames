import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration
//
// We configure the base path to match the PWA hosting subfolder `/imageframes`.
// This ensures that all assets and routes are correctly prefixed when deployed
// behind a subdirectory. See §7 of the specification for more details.
export default defineConfig({
  base: '/imageframes/',
  plugins: [react()],
});