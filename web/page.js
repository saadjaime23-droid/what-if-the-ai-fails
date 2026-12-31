import fs from 'node:fs';
import { DAYS } from '../src/days.js';
import { draw } from './scenes.js';
import { LIBRARIES, REPO, SITE, en, es } from './text.js';

const html = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const RUN = 'npx github:saadjaime23-droid/what-if-the-ai-fails', results = JSON.parse(fs.readFileSync(new URL('../measure/results.json', import.meta.url), 'utf8'));
const read = (name) => { try { return fs.readFileSync(new URL(`../cures/${name}`, import.meta.url), 'utf8').trimEnd(); } catch { return null; } };

/** What to write in one panel: { good, text }. good: 1 yes, 0 no, null it does not happen. */
export function outcome(key, day, t) {
  const c = t.card, seen = results[key].days[day]; if (!seen) return { good: null, text: c.does.none };
  const { does, calls, seconds = 0 } = seen;
  if (['silent', 'stalls'].includes(day)) return { good: 0, text: c.does.waits(does === 'waits' ? c.more(seconds) : c.time(seconds)) };
  if (does === 'says' && seconds > 30) return { good: 0, text: c.does.slow(calls, c.time(seconds)) };
  if (does === 'says') return { good: 1, text: calls > 1 ? c.does.tries(calls) : c.does.says };
  if (does === 'hints') return { good: 0, text: c.does.half }; if (does === 'mute') return { good: 0, text: c.does.blank };
  return { good: ['recovers', 'stops', 'breaks'].includes(does) ? 1 : 0, text: c.does[does] ?? c.does.says };
}
function cured(key, day, t) {
  const c = t.card.does; if (!results[key].days[day]) return { good: null, text: c.none };
  if (day === 'leaves') return { good: 1, text: c.stops };
  if (results[key].cured?.[day] === 'recovers') return { good: 1, text: c.recovers };
  return { good: 1, text: c.cured[day] ?? c.says };
}
const file = (key) => { const at = key.lastIndexOf('-'); return `${key.slice(0, at)}.${key.slice(at + 1)}`; };

export function page(lang, report) {
  const t = lang === 'es' ? es : en, c = t.card, base = lang === 'es' ? '../' : '', here = lang === 'es' ? `${SITE}es/` : SITE, all = Object.entries(LIBRARIES).flatMap(([language, list]) => list.map(([key, name]) => ({ key, name, language })));
  const data = Object.fromEntries(all.map(({ key, name, language }) => [key, { name: `${name} (${language})`, file: file(key), code: read(file(key)), asis: DAYS.map((day) => outcome(key, day.key, t)), cured: DAYS.map((day) => cured(key, day.key, t)) }]));
  const [first] = all, now = data[first.key], bad = now.asis.filter(({ good }) => good === 0).length;
  const command = (id, text) => `<div class="command"><pre tabindex="0"><code id="${id}">${html(text)}</code></pre><button type="button" data-copy="${id}">${t.copy}</button></div>`;
  const waits = all.map(({ key, name, language }) => ({ name, language, never: results[key].days.silent?.does === 'waits', seconds: results[key].days.silent?.seconds ?? 0 })).sort((a, b) => a.seconds - b.seconds), most = Math.max(...waits.map(({ seconds }) => seconds));
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${html(t.description)}">
<meta name="theme-color" content="#ffd21f">
<link rel="canonical" href="${here}">
<link rel="alternate" hreflang="en" href="${SITE}">
<link rel="alternate" hreflang="es" href="${SITE}es/">
<link rel="alternate" hreflang="x-default" href="${SITE}">
<meta property="og:type" content="website">
<meta property="og:title" content="${html(t.heading)}">
<meta property="og:description" content="${html(t.description)}">
<meta property="og:url" content="${here}">
<meta property="og:image" content="${SITE}social-preview.png">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}icon.svg" type="image/svg+xml">
<link rel="preload" href="${base}fonts/b612-bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}style.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'what-if-the-ai-fails', description: t.description, url: here, applicationCategory: 'DeveloperApplication', operatingSystem: 'Linux, macOS, Windows', offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, author: { '@type': 'Person', name: 'Jaime Saad', url: 'https://github.com/saadjaime23-droid' } })}</script>
</head>
<body>
<nav><b>what-if-the-ai-fails</b><a href="${REPO}">GitHub</a><a href="${lang === 'es' ? '../' : 'es/'}" hreflang="${lang === 'es' ? 'en' : 'es'}" lang="${lang === 'es' ? 'en' : 'es'}">${t.other}</a></nav>
<main>
<header><h1>${t.heading}</h1><p>${t.lead}</p></header>
<section class="card" aria-label="${c.label}">
  <form>
    <fieldset class="libraries"><legend>${c.library}</legend>${Object.entries(LIBRARIES).map(([language, list]) => `<div><span class="language">${language}</span>${list.map(([key, name]) => `<label><input type="radio" name="library" value="${key}"${key === first.key ? ' checked' : ''}><span>${name}</span></label>`).join('')}</div>`).join('')}</fieldset>
    <fieldset class="way"><legend>${c.way}</legend><label><input type="radio" name="way" value="asis" checked><span>${c.asis}</span></label><label><input type="radio" name="way" value="cured"><span>${c.cured}</span></label></fieldset>
  </form>
  <p id="status" role="status">${html(c.status(bad, now.name, false))}</p>
  <ol class="days">${DAYS.map((day, i) => { const name = t.days?.[day.key] ?? day.name; return `<li data-good="${now.asis[i].good}">${draw(day.key, '')}<i class="mark" aria-hidden="true"></i><h2>${name}</h2><p>${html(now.asis[i].text)}</p></li>`; }).join('')}</ol>
  <p class="note">${c.note} <a href="${REPO}/blob/main/measure/results.json">${c.data}</a></p>
</section>
<section class="ask"><h2>${t.ask.heading}</h2><p>${t.ask.text}</p>${command('command', `${RUN} http://localhost:3000/api/chat \\\n  --body '{"message":"hi"}' --start "npm run dev"`)}<p>${t.ask.script}</p>${command('script', `${RUN} -- python my_agent.py`)}<p>${t.ask.need}</p><p>${t.ask.out}</p><pre class="terminal" tabindex="0">${report}</pre></section>
<section class="waits"><h2>${t.waits.heading}</h2><p>${t.waits.text}</p><table><tbody>${waits.map(({ name, language, seconds, never }) => `<tr><th scope="row">${name} <span>${language}</span></th><td><i style="width:${Math.max(1, Math.round((seconds / most) * 100))}%"></i><b>${html(never ? c.more(seconds) : c.time(seconds))}</b></td></tr>`).join('')}</tbody></table></section>
<section class="cure"><h2>${t.cure.heading}</h2><p>${t.cure.text} ${t.cure.choose}</p><h3 id="cure-name">${now.name}</h3>${command('cure', now.code)}<p><a id="cure-link" href="${REPO}/blob/main/cures/${now.file}">${t.cure.open}</a></p></section>
<section class="how"><h2>${t.how.heading}</h2><dl>${t.how.steps.map(([title, text]) => `<div><dt>${title}</dt><dd>${text}</dd></div>`).join('')}</dl></section>
</main>
<footer><p>${t.foot} <a href="${REPO}">${t.code}</a></p><p>${t.made}</p></footer>
<script type="application/json" id="data">${JSON.stringify({ copy: t.copy, copied: t.copied, repo: `${REPO}/blob/main/cures/`, status: [c.status('%', '#', false), c.status('%', '#', true)], libraries: data }).replace(/</g, '\\u003c')}</script>
<script type="module" src="${base}app.js"></script>
</body>
</html>
`;
}

export const sitemap = (date) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${['', 'es/'].map((path) => `<url><loc>${SITE}${path}</loc><lastmod>${date}</lastmod><xhtml:link rel="alternate" hreflang="en" href="${SITE}"/><xhtml:link rel="alternate" hreflang="es" href="${SITE}es/"/></url>`).join('\n')}
</urlset>
`;
