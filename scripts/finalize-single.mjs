// Turns the single-file build into a truly standalone index.html:
// removes references to external PWA assets and inlines the favicon.
import { readFileSync, writeFileSync, statSync } from 'node:fs';

const source = 'dist-single/index.html';
let html = readFileSync(source, 'utf8');
const favicon = readFileSync('public/favicon.svg', 'utf8');
const faviconUri = `data:image/svg+xml,${encodeURIComponent(favicon)}`;

html = html
  .replace(/<link rel="manifest"[^>]*>/g, '')
  .replace(/<link rel="apple-touch-icon"[^>]*>/g, '')
  .replace(/<link\s+rel="apple-touch-startup-image"[\s\S]*?\/>/g, '')
  .replace(/href="(\.\/|\/)?favicon\.svg"/g, `href="${faviconUri}"`);

writeFileSync(source, html);
writeFileSync('VYORA.html', html);

const size = statSync('VYORA.html').size;
console.log(`VYORA.html gerado (${(size / 1024 / 1024).toFixed(2)} MB) — abra com duplo clique, sem servidor.`);
