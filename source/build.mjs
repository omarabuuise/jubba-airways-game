// Builds dist/index.html: one self-contained file (three.js and all code inlined).
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const out = await build({ entryPoints: ['src/app.js'], bundle: true, format: 'esm', minify: true, write: false });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
let html = readFileSync('src/index.html', 'utf8')
  .replace(/<script type="importmap">[\s\S]*?<\/script>\n/, '')
  .replace('<script type="module" src="./app.js"></script>', '<script type="module">\n' + js + '\n</script>');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
