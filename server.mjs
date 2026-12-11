// Production-сервер: статика с готовым сжатием br/gzip и заголовками безопасности.
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chat } from './chat.mjs';
import { kp } from './kp.mjs';

const ROOT = fileURLToPath(new URL('./dist/', import.meta.url));
const PORT = Number(process.env.PORT || 4321);
const SITE = 'https://reconcept.ru';
process.on('unhandledRejection', (e) => console.error(e)); // ошибка в одном запросе не роняет сервер
const HOST = process.env.HOST || '0.0.0.0';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.avif': 'image/avif',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.mp4': 'video/mp4', '.pdf': 'application/pdf',
};

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://mc.yandex.ru https://mc.yandex.com https://yastatic.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://mc.yandex.ru https://mc.yandex.com",
  "font-src 'self'",
  "connect-src 'self' https://mc.yandex.ru https://mc.yandex.com wss://mc.yandex.ru",
  "frame-src https://mc.yandex.ru https://mc.yandex.com https://kinescope.io https://*.kinescope.io",
  "frame-ancestors 'self' https://metrika.yandex.ru https://metrica.yandex.com https://*.webvisor.com https://webvisor.com",
  "base-uri 'self'", "form-action 'self'", "object-src 'none'",
].join('; ');

const SECURITY = {
  'Content-Security-Policy': CSP,
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

// 301 со старых адресов Tilda (K11) и склейка дублей блога (SEO2)
const REDIRECTS = new Map([
  ['/services/naming', '/services/brand-identity-design'],
  ['/blog/kak-v-2025-m-sdelat-prodayushij-lending-kotoryj-horosh-v-seo', '/blog/seo-dlya-lendinga'],
  ['/blog/cto-takoe-taksonomia-sajta', '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo'],
  ['/blog/kak-sozdat-seo-klaster-za-10-minut', '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo'],
  ['/blog/seo-na-osnove-temy', '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo'],
  ['/blog/prodvizhenie-sajtov-tematicheskim-avtoritetom', '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo'],
  ['/blog/kak-prodvinut-sajt-v-yandeks-i-google-tematicheskim-avtoritetom', '/blog/klasterizacia-kontenta-samyj-dejstvennyj-metod-seo'],
  ['/blog/21-dlya-kakoj-otrasli-ne-podkhodyat-lendingi', '/blog/10-mifov-o-lendingah-kotorym-ne-stoit-verit'],
  ['/blog/obshie-cherty-horoshih-internet-magazinov', '/blog/citajte-esli-vy-delaete-internet-magazin-ctoby-zarabatyvat-den-gi'],
  ['/blog/shest-problem-onlajn-torgovli', '/blog/citajte-esli-vy-delaete-internet-magazin-ctoby-zarabatyvat-den-gi'],
  ['/blog/31-prostaa-idea-kontenta-dla-koucej', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  // SEO3 этап 2: внешние ссылки на удалённые адреса (утверждено владельцем 11.12.2026)
  ['/blog/statisticheska-dropshippinga', '/blog/citajte-esli-vy-delaete-internet-magazin-ctoby-zarabatyvat-den-gi'],
  ['/blog/srednyaya-stoimost-zakaza-aov-v-ecommerce', '/blog/citajte-esli-vy-delaete-internet-magazin-ctoby-zarabatyvat-den-gi'],
  ['/blog/cto-podkast-daet-biznesu', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  ['/blog/chem-zamenit-voronku-prodazh', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  ['/blog/kak-povysit-seo-rejting-klyuchevyh-stranic', '/blog/kak-raskrutit-sajt-esli-vy-sdelali-ego-v-2022-m'],
  ['/blog/kakie-kompanii-lidiruyut-v-oblasti-iskusstvennogo-intellekta', '/services/custom-software'],
  ['/blog/40-lucsih-primerov-stranicy-404-osibki', '/blog'],
  ['/blog/kak-ispol-zovat-pravilo-tretej-v-veb-dizajne', '/services/development'],
  ['/blog/3-sposoba-pisat-poleznye-instrukcii-i-privlec-na-sajt-mnogo-klientov', '/blog/statejnoe-prodvizenie-sajtov-voz-mem-vas-sajt-na-seo-prodvizenie'],
  ['/blog/43-5-ili-5-tysyach-posetitelej-na-vashem-sajte-v-den-reshajte', '/blog/statejnoe-prodvizenie-sajtov-voz-mem-vas-sajt-na-seo-prodvizenie'],
  ['/blog/perestante-boatsya-kritikov-tvorite', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  ['/blog/ne-prenebregajte-prodvizeniem-v-profil-nyh-soobsestvah', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  ['/blog/seo-model-rancho-optimiziruj-sajt-pod-ii-poisk', '/blog/kak-raskrutit-sajt-esli-vy-sdelali-ego-v-2022-m'],
  ['/blog/ii-poisk-voruet-vash-trafik-no-vam-ne-o-chem-bespokoitsya', '/blog/kak-raskrutit-sajt-esli-vy-sdelali-ego-v-2022-m'],
  ['/services/sozdayom_bystrye_internet_magaziny', '/services/e-commerce-website-development'],
  ['/services/obespechivaem_kontent_marketing', '/blog/chto-takoe-kontent-marketing-ischerpyvayushee-rukovodstvo-po-kontent-marketingu'],
  ['/portfolio/dizayn-veloformy-Tur-de-Kamyshin-24', '/services/brand-identity-design'],
  ['/services/website-management', '/services'], ['/services2', '/services'], ['/sitemap-index.xml', '/sitemap.xml'], ['/sitemap-0.xml', '/sitemap.xml'],
  ...['/portfolio', '/azalia-illustrator', '/video', '/alias'].map((p) => [p, '/']),
  ...['website-development-elastur', 'website-development-sport-innovaciya', 'online-platform-development-etiming', 'website-design-development-enli', 'website-development-prinnnt', 'landing-page-development-shomburg', 'landing-page-development-qruto', 'landing-page-development-agava', 'e-commerce-website-development-artur-valiahmetov'].map((s) => [`/portfolio/${s}`, '/']),
]);
const redirectTo = (p) => REDIRECTS.get(p) ?? (p.startsWith('/tpost/') ? '/' : null);

async function file(p) {
  try { const s = await stat(p); return s.isFile() ? s : null; } catch { return null; }
}

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  let path;
  try { path = decodeURIComponent(url.pathname); } catch { return false; }
  if (path.includes('\0') || /^\/kp\/view(\.html)?$/i.test(path)) return false; // шаблон КП отдаёт только kp.mjs
  const rel = normalize(path).replace(/^(\.\.[/\\])+/, '');
  const cands = rel.endsWith('/') ? [join(rel, 'index.html')] : [rel, rel + '.html'];
  for (const c of cands) {
    const abs = join(ROOT, c);
    if (!abs.startsWith(ROOT)) return false;
    const st = await file(abs);
    if (!st) continue;
    const ext = extname(abs);
    const type = TYPES[ext] || 'application/octet-stream';
    const kpx = c.startsWith('/kp/') ? { 'X-Robots-Tag': 'noindex, nofollow' } : {};
    const immutable = c.startsWith('/_astro/') || c.startsWith('/fonts/');
    const headers = {
      ...SECURITY, ...kpx, 'Content-Type': type, Vary: 'Accept-Encoding',
      'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'public, max-age=0, must-revalidate' : 'public, max-age=86400',
    };
    const ae = String(req.headers['accept-encoding'] || '');
    let send = abs, size = st.size;
    for (const [enc, suf] of [['br', '.br'], ['gzip', '.gz']]) {
      if (!ae.includes(enc)) continue;
      const z = await file(abs + suf);
      if (z) { send = abs + suf; size = z.size; headers['Content-Encoding'] = enc; break; }
    }
    headers['Content-Length'] = size;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end(), true;
    createReadStream(send).pipe(res);
    return true;
  }
  return false;
}

async function notFound(res) {
  const p = join(ROOT, '404.html');
  res.writeHead(404, { ...SECURITY, 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' });
  if (await file(p)) createReadStream(p).pipe(res); else res.end('Not found');
}

http.createServer(async (req, res) => {
  try {
    // Без www и без хвостового слэша
    const url = new URL('http://x/' + req.url.replace(/^[/\\]+/, '')); // без //host и абсолютных адресов — редирект только внутри сайта
    const host = String(req.headers.host || '');
    if (host.startsWith('www.')) { res.writeHead(301, { Location: `${SITE}${url.pathname}${url.search}` }); return res.end(); }
    if (url.pathname.startsWith('/api/chat/')) return await chat(req, res, url);
    if (url.pathname.startsWith('/api/kp/') || /^\/kp\/[\w-]{32}$/.test(url.pathname)) return await kp(req, res, url, { SECURITY, ROOT, notFound });
        if (url.pathname.endsWith('.html')) { res.writeHead(301, { Location: url.pathname.replace(/(index)?\.html$/, '') || '/' }); return res.end(); }
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      res.writeHead(301, { Location: url.pathname.replace(/\/+$/, '') + url.search }); return res.end();
    }
    if (url.pathname === '/index' || url.pathname === '/index.html') { res.writeHead(301, { Location: '/' }); return res.end(); }
    const to = redirectTo(url.pathname);
    if (to) { res.writeHead(301, { Location: to }); return res.end(); }
    if (url.pathname === '/kp/chat') { url.searchParams.set('chat', 'kp'); res.writeHead(302, { Location: '/' + url.search }); return res.end(); } // короткая ссылка на чат с КП (реклама)
    if (await serveStatic(req, res, url)) return;
    return notFound(res);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(500, { 'Cache-Control': 'no-store' }); res.end();
  }
}).listen(PORT, HOST, () => console.log(`reconcept.ru listening on ${HOST}:${PORT}`));
