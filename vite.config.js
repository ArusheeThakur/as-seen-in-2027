import { defineConfig } from 'vite';

// GitHub Pages serves the site from /as-seen-in-2027/, so production builds
// use that as the base. Anything in /public should be referenced through
// import.meta.env.BASE_URL (see src/config.js -> asset()).
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/as-seen-in-2027/' : '/',
}));
