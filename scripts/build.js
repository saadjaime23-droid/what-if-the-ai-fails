#!/usr/bin/env node
// Makes the website in site/. There is nothing to install: it only copies and writes.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { page, sitemap } from '../web/page.js';
import { KEY } from './indexnow.js';

const file = (path) => new URL(`../${path}`, import.meta.url);
const COLORS = { 1: ['<b>', '</b>'], 2: ['<span class="d">', '</span>'], 31: ['<span class="r">', '</span>'], 32: ['<span class="g">', '</span>'], 33: ['<span class="y">', '</span>'], 35: ['<span class="m">', '</span>'] };

/** The colours of a terminal, as HTML. */
export const paint = (text) => {
  let close = '';
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\x1b\[(\d+)m/g, (_, code) => { if (code === '0') { const end = close; close = ''; return end; } const [open, end] = COLORS[code]; close = end; return open; });
};

export function site(out = file('site/')) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(new URL('es/', out), { recursive: true });
  const put = (name, content) => fs.writeFileSync(new URL(name, out), content);
  const report = paint(fs.readFileSync(file('docs/report.txt'), 'utf8').replace(/^\n+|\s+$/g, ''));
  put('index.html', page('en', report));
  put('es/index.html', page('es', report));
  for (const name of ['app.js', 'style.css', 'icon.svg']) fs.cpSync(file(`web/${name}`), new URL(name, out));
  fs.cpSync(file('web/fonts'), new URL('fonts/', out), { recursive: true });
  put('sitemap.xml', sitemap(new Date().toISOString().slice(0, 10)));
  put(`${KEY}.txt`, KEY);
  put('google08c8985f578916e9.html', 'google-site-verification: google08c8985f578916e9.html');
  if (fs.existsSync(file('docs/social-preview.png'))) fs.cpSync(file('docs/social-preview.png'), new URL('social-preview.png', out));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { site(); console.log('The website is in site/.'); }
