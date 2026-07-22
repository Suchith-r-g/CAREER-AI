import esbuild from 'esbuild';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const entryFile = path.join(rootDir, 'client', 'src', 'main.jsx');
const outFile = path.join(rootDir, 'server', 'public', 'main.js');
const watch = process.argv.includes('--watch');

await mkdir(path.dirname(outFile), { recursive: true });

const options = {
  absWorkingDir: rootDir,
  entryPoints: ['./client/src/main.jsx'],
  bundle: true,
  format: 'esm',
  loader: { '.jsx': 'jsx' },
  outfile: './server/public/main.js',
  sourcemap: watch,
  minify: !watch,
  logLevel: 'info'
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log('CareerPilot client build is watching for changes.');
  process.stdin.resume();
} else {
  await esbuild.build(options);
  console.log('CareerPilot client bundle built.');
}
