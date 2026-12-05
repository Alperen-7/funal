#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TARGET_DIRS = [path.join(ROOT, 'out'), path.join(ROOT, 'www')];
const OUT_DIR = TARGET_DIRS[0];

// Yalnizca uygulamanin calismasi icin gereken dosyalar. Whitelist kullaniyoruz ki
// .env, secrets/, *.py, *.sql, test dosyalari gibi seyler asla mobil pakete girmesin.
const WEB_FILES = [
  'index.html',
  'login.html',
  'login.css',
  'style.css',
  'config.js',
  'bist_stocks.js',
  'bist_stocks.json',
  'mobile.js',
  'supabase_sync.js',
  'sw.js',
  'app.js',
];

function resolveApiBaseUrl() {
  const raw = (process.env.API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  let parsed;
  try {
    parsed = new URL(raw);
  } catch (e) {
    throw new Error('API_BASE_URL gecerli bir URL degil: ' + raw);
  }
  if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
    throw new Error('API_BASE_URL https olmali (magaza kurallari ve ATS/cleartext kisitlari): ' + raw);
  }
  return parsed.origin + parsed.pathname.replace(/\/+$/, '');
}

function build() {
  const apiBase = resolveApiBaseUrl();
  const runtime = 'window.MYTAKIP_RUNTIME = ' + JSON.stringify({ API_BASE_URL: apiBase }) + ';\n';

  for (const dir of TARGET_DIRS) {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });

    for (const file of WEB_FILES) {
      const src = fs.existsSync(path.join(ROOT, 'web', file))
        ? path.join(ROOT, 'web', file)
        : path.join(ROOT, file);
      if (!fs.existsSync(src)) {
        throw new Error('Eksik web dosyasi: ' + file);
      }
      fs.copyFileSync(src, path.join(dir, file));
    }

    fs.writeFileSync(path.join(dir, 'runtime-config.js'), runtime, 'utf8');
    fs.writeFileSync(path.join(dir, '.nojekyll'), '', 'utf8');

    const legacyWebDir = path.join(dir, 'web');
    fs.mkdirSync(legacyWebDir, { recursive: true });
    const legacyRedirectHtml = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MyTakip Yönlendiriliyor...</title>
  <meta http-equiv="refresh" content="0; url=../" />
  <script>
    (function () {
      window.location.replace('../' + window.location.search + window.location.hash);
    })();
  </script>
</head>
<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1120;color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,sans-serif;text-align:center;">
  <div>
    <p style="font-size:16px;font-weight:600;margin-bottom:8px;">MyTakip açılıyor...</p>
    <a href="../" style="color:#818cf8;">Devam etmek için dokunun</a>
  </div>
</body>
</html>
`;
    fs.writeFileSync(path.join(legacyWebDir, 'index.html'), legacyRedirectHtml, 'utf8');

    const fallback404Html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MyTakip</title>
  <script>
    (function () {
      var parts = window.location.pathname.split('/').filter(Boolean);
      var base = (window.location.hostname.endsWith('github.io') && parts.length > 0)
        ? '/' + parts[0] + '/'
        : '/';
      if (window.location.pathname !== base) {
        window.location.replace(base + window.location.search + window.location.hash);
      }
    })();
  </script>
</head>
<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1120;color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,sans-serif;text-align:center;">
  <div>
    <p style="font-size:16px;font-weight:600;margin-bottom:8px;">MyTakip ana sayfasına yönlendiriliyorsunuz...</p>
    <a href="/funal/" style="color:#818cf8;">Ana sayfaya git</a>
  </div>
</body>
</html>
`;
    fs.writeFileSync(path.join(dir, '404.html'), fallback404Html, 'utf8');
  }

  console.log('out/ ve www/ hazir: ' + WEB_FILES.length + ' dosya + runtime-config.js');
  if (!apiBase) {
    console.warn('UYARI: API_BASE_URL tanimli degil. Mobil uygulama push kaydi ve /api cagrilarini yapamaz.');
    console.warn('       Ornek: API_BASE_URL=https://api.ornek.com npm run build:web');
  }
}

if (require.main === module) {
  build();
}

module.exports = { build, resolveApiBaseUrl, WEB_FILES, OUT_DIR };
