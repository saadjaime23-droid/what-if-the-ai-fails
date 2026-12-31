// Runs one of the cures, with a short patience, so that the days pass quickly.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const name = process.argv[2], file = new URL(`./.cure-${name}.mjs`, import.meta.url);
fs.writeFileSync(file, fs.readFileSync(new URL(`../cures/${name}.js`, import.meta.url), 'utf8').replace(/PATIENCE = \d+_000/, 'PATIENCE = 2_500'));
const { answer } = await import(file.href ?? pathToFileURL(file));
await answer(name === 'google' ? 'Tell me a story' : [{ role: 'user', content: 'Tell me a story' }], (text) => process.stdout.write(text), new AbortController().signal);
