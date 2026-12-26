#!/usr/bin/env node
// Renders the source images for the native app icons and launch screens into assets/ from icons/icon.svg, then
// `capacitor-assets generate` turns them into every size iOS and Android need. Usage: npm run app:icons
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), out = path.join(root, 'assets');
const svg = fs.readFileSync(path.join(root, 'icons/icon.svg'), 'utf8');
const font = 'data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'fonts/barlow-condensed-900.woff2')).toString('base64');
const BOLT = /<path filter="url\(#glow\)"[^>]*\/>/;
const withoutBolt = svg.replace(BOLT, '');
// The bolt alone on transparency, shrunk into the middle 60 % (Android masks adaptive icons to a circle or squircle).
const boltOnly = svg.replace(/<rect[\s\S]*?(?=<path filter)/, '').replace(BOLT, m => `<g transform="translate(256 256) scale(.85) translate(-256 -241)">${m}</g>`);
const page = (body, size) => `<!doctype html><html><head><style>@font-face{font-family:T;src:url(${font})}
html,body{margin:0;width:${size}px;height:${size}px;overflow:hidden;background:transparent}svg{display:block;width:100%;height:100%}</style></head><body>${body}</body></html>`;
const splash = dark => page(`<div style="width:100%;height:100%;background:${dark ? '#05040f' : '#09091a'};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:90px">
  <div style="width:760px;height:760px;border-radius:170px;overflow:hidden;box-shadow:0 0 160px #ff4eb866">${svg}</div>
  <div style="font:900 190px/1 T;letter-spacing:12px;color:#fff;font-style:italic">MORBID <span style="color:#ddff46">RACERS</span></div></div>`, 2732);
const JOBS = [
  ['icon-only.png', 1024, page(svg, 1024), false],
  ['icon-background.png', 1024, page(withoutBolt, 1024), false],
  ['icon-foreground.png', 1024, page(boltOnly, 1024), true],
  ['splash.png', 2732, splash(false), false],
  ['splash-dark.png', 2732, splash(true), false],
];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  for (const [name, size, html, transparent] of JOBS) {
    const p = await browser.newPage({ viewport: { width: size, height: size } });
    await p.setContent(html); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(out, name), omitBackground: transparent });
    await p.close(); console.log(`assets/${name} ${size}×${size}`);
  }
  await browser.close();
})();
