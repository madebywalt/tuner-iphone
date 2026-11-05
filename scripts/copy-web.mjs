// Copies the web app from ../tuner-app/public into www/ so Capacitor can bundle it.
// Run with: npm run web   (or npm run sync, which also updates the Xcode project)
import { cpSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, '..', 'tuner-app', 'public');
const dest = join(root, 'www');
// web-only files: service worker, crawler files, share image, headers
const skip = new Set(['.DS_Store', '_headers', 'sw.js', 'robots.txt', 'sitemap.xml', 'llms.txt', 'og.png', 'manifest.webmanifest', '404.html']);

if (!existsSync(join(src, 'index.html'))) {
  console.error('Could not find ' + src + '/index.html. Keep tuner-app next to tuner-iphone.');
  process.exit(1);
}
rmSync(dest, { recursive: true, force: true });
cpSync(src, dest, { recursive: true, filter: p => !skip.has(p.split(/[\\/]/).pop()) });
console.log('Copied tuner into www/: ' + readdirSync(dest).join(', '));
