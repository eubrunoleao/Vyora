/**
 * Verifica o build de produção como PWA instalável.
 * Roda depois de `npm run build`:
 *
 *   node scripts/verify-pwa.mjs
 *
 * Checa manifest, ícones (tamanho real do PNG), meta tags iOS, safe areas no
 * CSS compilado e precache do service worker. Não substitui o teste em um
 * iPhone físico, mas cobre os critérios que dá para validar sem dispositivo.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
const failures = [];
const passes = [];

function check(label, condition, detail) {
  if (condition) passes.push(label);
  else failures.push(detail ? `${label} (${detail})` : label);
}

function read(rel) {
  return readFileSync(join(dist, rel));
}

function pngSize(buffer) {
  if (buffer.length < 24 || buffer.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function checkPng(rel, width, height) {
  if (!existsSync(join(dist, rel))) {
    failures.push(`${rel} ausente`);
    return;
  }
  const size = pngSize(read(rel));
  check(
    `${rel} ${width}x${height}`,
    size?.width === width && size?.height === height,
    size ? `encontrado ${size.width}x${size.height}` : 'PNG inválido',
  );
}

check('dist/index.html existe', existsSync(join(dist, 'index.html')));
check('dist/manifest.webmanifest existe', existsSync(join(dist, 'manifest.webmanifest')));
check('dist/sw.js existe', existsSync(join(dist, 'sw.js')));

if (existsSync(join(dist, 'manifest.webmanifest'))) {
  const manifest = JSON.parse(read('manifest.webmanifest').toString('utf8'));
  check('manifest.name = VYORA', manifest.name === 'VYORA', manifest.name);
  check('manifest.short_name = VYORA', manifest.short_name === 'VYORA', manifest.short_name);
  check('manifest.display = standalone', manifest.display === 'standalone', manifest.display);
  check('manifest.start_url definido', Boolean(manifest.start_url), manifest.start_url);
  check('manifest.scope definido', Boolean(manifest.scope), manifest.scope);
  check('manifest.theme_color definido', Boolean(manifest.theme_color), manifest.theme_color);
  check('manifest.background_color definido', Boolean(manifest.background_color), manifest.background_color);
  check('manifest.description definida', Boolean(manifest.description));
  check('manifest.lang = pt-BR', manifest.lang === 'pt-BR', manifest.lang);

  const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
  check('manifest tem ícone 192', icons.some((i) => i.sizes === '192x192'));
  check('manifest tem ícone 512', icons.some((i) => i.sizes === '512x512'));
  check('manifest tem ícone maskable', icons.some((i) => String(i.purpose).includes('maskable')));
  for (const icon of icons) {
    check(`ícone do manifest existe: ${icon.src}`, existsSync(join(dist, icon.src)));
  }
}

checkPng('icons/icon-192.png', 192, 192);
checkPng('icons/icon-512.png', 512, 512);
checkPng('icons/icon-maskable-512.png', 512, 512);
checkPng('apple-touch-icon.png', 180, 180);
checkPng('favicon-32.png', 32, 32);
checkPng('splash/splash-1170x2532.png', 1170, 2532);
checkPng('splash/splash-1284x2778.png', 1284, 2778);
checkPng('splash/splash-1290x2796.png', 1290, 2796);

if (existsSync(join(dist, 'index.html'))) {
  const html = read('index.html').toString('utf8');
  check('HTML linka o manifest', /rel="manifest"/.test(html));
  check('HTML tem apple-touch-icon', /rel="apple-touch-icon"/.test(html));
  check('HTML tem apple-mobile-web-app-capable', /apple-mobile-web-app-capable" content="yes"/.test(html));
  check('HTML tem apple-mobile-web-app-title', /apple-mobile-web-app-title" content="VYORA"/.test(html));
  check('HTML tem apple-mobile-web-app-status-bar-style', /apple-mobile-web-app-status-bar-style/.test(html));
  check('HTML tem theme-color', /name="theme-color"/.test(html));
  check('HTML tem viewport-fit=cover', /viewport-fit=cover/.test(html));
  check('HTML tem splash screens iOS', /apple-touch-startup-image/.test(html));
}

if (existsSync(join(dist, 'sw.js'))) {
  const sw = read('sw.js').toString('utf8');
  check('SW precacheia index.html', sw.includes('index.html'));
  check('SW limpa caches antigos na ativação', /cleanupOutdatedCaches/.test(sw));
  check('SW não referencia IndexedDB', !/indexedDB/i.test(sw));
}

if (existsSync(join(dist, 'assets'))) {
  const { readdirSync } = await import('node:fs');
  const css = readdirSync(join(dist, 'assets')).filter((file) => file.endsWith('.css'));
  const cssText = css.map((file) => read(join('assets', file)).toString('utf8')).join('\n');
  check('CSS compilado usa safe-area-inset', cssText.includes('safe-area-inset'));
}

console.log(`\nVYORA PWA - ${passes.length} verificações OK, ${failures.length} falha(s)\n`);
if (failures.length > 0) {
  for (const failure of failures) console.error(`  FALHOU: ${failure}`);
  console.error('\nCorrija o build antes de publicar.');
  process.exit(1);
}
console.log('Build pronto para instalação como PWA (standalone) em HTTPS.');
