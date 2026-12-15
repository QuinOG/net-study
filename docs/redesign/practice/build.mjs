// Inlines fonts and Pip art into index.html so the prototype works offline.
// Run: node docs/redesign/practice/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const pip = join(here, '../../../public/pip');
const b64 = (f, type) => `data:${type};base64,${readFileSync(join(pip, f)).toString('base64')}`;

const out = readFileSync(join(here, 'source.html'), 'utf8')
  .replace('__JAKARTA__', b64('plus-jakarta-sans-latin-wght-normal.woff2', 'font/woff2'))
  .replace('__DM__', b64('dm-sans-latin-wght-normal.woff2', 'font/woff2'))
  .replace('__PIP_READING__', b64('pip-reading.webp', 'image/webp'));

writeFileSync(join(here, 'index.html'), out);
console.log(`index.html ${(out.length / 1024).toFixed(0)} KB`);
