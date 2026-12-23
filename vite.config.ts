import fs from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const read = (f: string) => fs.readFileSync(new URL(f, import.meta.url), 'utf8').trim();
/** Puts the first picture of the loading screen into the page itself, and tells the page where its 3D scene is. */
const loading = (): Plugin => ({
  name: 'loading-screen',
  transformIndexHtml: { order: 'post', handler: (html, { bundle }) => {
    const made = Object.values(bundle ?? {}).filter((c) => c.type === 'chunk'), scene = made.find((c) => c.isEntry && c.name === 'loading'), more = scene ? scene.imports.map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`).join('\n') : '';
    if (bundle && !scene) throw new Error('The loading scene is missing from the build');
    return html.replace('<!--loading-style-->', () => `<style>${read('src/loading/loading.css').replace(/\/\*.*?\*\/\s*/g, '').replace(/\n/g, '')}</style>\n${more}`).replace('<!--loading-map-->', () => read('src/loading/contours.svg')).replace('<html ', `<html data-scene="${scene ? `/${scene.fileName}` : '/src/loading/worker.ts'}" `);
  } },
});

export default defineConfig({
  plugins: [react(), loading()],
  build: { chunkSizeWarningLimit: 900, rollupOptions: { input: { index: 'index.html', loading: 'src/loading/worker.ts' }, output: { manualChunks: (id: string) => (/node_modules.three/.test(id) ? 'three' : /node_modules.(react|scheduler)/.test(id) ? 'react' : undefined) } } },
  server: { port: 4191, proxy: { '/api': 'http://localhost:4190' } },
});
