// Purpose: Configure the build and development tooling for this project.
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {securityHeaders} from './scripts/security-headers';
import {KEEP_PX, pxToRem} from './src/lib/pxToRem.js';

// Big screens: px sizes in the CSS become rem, so the whole design can grow with the screen (see src/lib/pxToRem.js)
const bigScreens: any = {
  postcssPlugin: 'px-to-rem',
  Declaration(d: {prop: string; value: string; parent?: {selector?: string; parent?: {params?: string}}}) {
    if (d.prop.startsWith('stroke') || KEEP_PX.test(d.parent?.selector || '') || KEEP_PX.test(d.parent?.parent?.params || '')) return;
    const v = pxToRem(d.value);
    if (v !== d.value) d.value = v;
  },
};

function nonBlockingCssPlugin(): Plugin {
  return {
    name: 'non-blocking-css',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        /<link rel="stylesheet"([^>]*)href="([^"]+\.css)"([^>]*)>/g,
        '<link data-main-css rel="preload" as="style"$1href="$2"$3 onload="this.onload=null;this.rel=\'stylesheet\'"><noscript><link rel="stylesheet"$1href="$2"$3></noscript>',
      );
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), nonBlockingCssPlugin(), securityHeaders()],
    css: {postcss: {plugins: [bigScreens]}},
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // Dev only: same-origin access to the API and the admin dashboard (keeps cookies first-party)
      proxy: {
        '/api': { target: process.env.API_PROXY || 'http://localhost:4000', changeOrigin: false },
        '/admin': { target: process.env.ADMIN_PROXY || 'http://localhost:5174', ws: true },
      },
    },
  };
});
