import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const fromApp = createRequire(new URL('../../apps/desktop/package.json', import.meta.url));
const { build } = await import(pathToFileURL(fromApp.resolve('vite')).href);
const packages = ['react', 'react-dom'];
await build({
  root: here,
  configFile: false,
  publicDir: false,
  resolve: {
    alias: Object.fromEntries(
      packages.map((name) => [name, dirname(fromApp.resolve(name + '/package.json'))]),
    ),
  },
  esbuild: { jsx: 'automatic' },
  build: { target: 'es2022', outDir: join(here, 'dist'), emptyOutDir: true },
});
