#!/usr/bin/env node
// Draws docs/report.svg from docs/report.txt, the report of a chat written like most first examples.
// To make the text again, with FORCE_COLOR=1: node bin/what-if-the-ai-fails.js http://localhost:3000/api/chat --body '{"message":"hi"}' --start "node chat.mjs" > docs/report.txt
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), text = fs.readFileSync(`${root}/docs/report.txt`, 'utf8');
const COLORS = { 1: '#ffffff', 2: '#b9c8ec', 31: '#ff9f97', 32: '#7fe0a0', 33: '#ffd21f' }, W = 8.43, H = 21;
const lines = text.replace(/^\n+|\s+$/g, '').split('\n'), wide = Math.max(...lines.map((line) => line.replace(/\x1b\[\d+m/g, '').length));
const safe = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let body = '';
lines.forEach((line, row) => {
  let column = 0, code = '0';
  for (const part of line.split(/(\x1b\[\d+m)/)) {
    const change = /^\x1b\[(\d+)m$/.exec(part);
    if (change) { code = change[1]; continue; }
    if (!part) continue;
    const fill = COLORS[code] ?? '#ffffff', y = 30 + row * H;
    if (part.trim()) body += `<text x="${(24 + (column + part.search(/\S/)) * W).toFixed(1)}" y="${y}" textLength="${(part.trim().length * W).toFixed(1)}" fill="${fill}"${code === '1' ? ' font-weight="700"' : ''}>${safe(part.trim())}</text>`;
    column += part.length;
  }
});
// The table of the README, in both languages, from what was measured.
const results = JSON.parse(fs.readFileSync(`${root}/measure/results.json`, 'utf8')), NAMES = { openai: 'OpenAI', 'openai-responses': 'OpenAI (responses)', anthropic: 'Anthropic', vercel: 'Vercel AI SDK (`textStream`)', langchain: 'LangChain', google: 'Google', ollama: 'Ollama', litellm: 'LiteLLM' };
const T = {
  en: { head: ['', 'It is down', 'It never answers', 'It stops in the middle', 'It ends too soon', '`max_tokens`', 'The person leaves'], time: (s) => (s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`), more: (s) => `more than ${Math.floor(s / 60)} min`, says: (n) => (n > 1 ? `error, ${n} calls` : 'error, 1 call'), in: 'in', half: 'half, no error', blank: 'nothing, no error', keeps: 'the AI goes on', stops: 'the AI stops' },
  es: { head: ['', 'Está caída', 'Nunca contesta', 'Se calla a la mitad', 'Acaba antes', '`max_tokens`', 'La persona se va'], time: (s) => (s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`), more: (s) => `más de ${Math.floor(s / 60)} min`, says: (n) => (n > 1 ? `error, ${n} llamadas` : 'error, 1 llamada'), in: 'en', half: 'media, sin error', blank: 'nada, sin error', keeps: 'la IA sigue', stops: 'la IA se calla' },
};
const cell = (seen, day, t) => { if (!seen) return ''; const { does, calls, seconds = 0 } = seen; if (['silent', 'stalls'].includes(day)) return `**${does === 'waits' ? t.more(seconds) : t.time(seconds)}**`; if (does === 'says') return seconds > 30 ? `**${t.says(calls)}, ${t.in} ${t.time(seconds)}**` : t.says(calls); return does === 'stops' ? t.stops : `**${t[does] ?? does}**`; };
for (const [lang, name] of [['en', 'README.md'], ['es', 'README.es.md']]) {
  const t = T[lang], rows = ['js', 'py'].flatMap((end) => Object.keys(NAMES).filter((key) => results[`${key}-${end}`]).map((key) => { const { version, days } = results[`${key}-${end}`]; return `| ${NAMES[key]}, ${end === 'js' ? 'JavaScript' : 'Python'} ${version} | ${['overloaded', 'silent', 'stalls', 'cut', 'limit', 'leaves'].map((day) => cell(days[day], day, t)).join(' | ')} |`; }));
  const table = `| ${t.head.join(' | ')} |\n|${'---|'.repeat(t.head.length)}\n${rows.join('\n')}`, path = `${root}/${name}`;
  fs.writeFileSync(path, fs.readFileSync(path, 'utf8').replace(/<!-- table -->[\s\S]*<!-- \/table -->/, () => `<!-- table -->\n${table}\n<!-- /table -->`));
}
const width = Math.ceil(48 + wide * W), height = 40 + lines.length * H;
fs.writeFileSync(`${root}/docs/report.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="14"><rect width="100%" height="100%" fill="#0a1f5c"/>${body}</svg>\n`);
