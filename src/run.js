// Starts programs that believe that the pretend AI is the real one.
import { spawn } from 'node:child_process';
import net from 'node:net';

/** Where each library looks for the address of the AI, and a key, so that nobody complains that it is missing. */
export function surroundings(url, env = process.env) {
  const key = 'sk-pretend-0000000000000000', address = {
    OPENAI_BASE_URL: `${url}/v1`, OPENAI_API_BASE: `${url}/v1`, ANTHROPIC_BASE_URL: url, ANTHROPIC_API_URL: url, GOOGLE_GEMINI_BASE_URL: url, OLLAMA_HOST: url, OLLAMA_BASE_URL: url,
    OPENAI_API_KEY: key, ANTHROPIC_API_KEY: key, GEMINI_API_KEY: key, OPENAI_AGENTS_DISABLE_TRACING: '1',
  };
  const near = ['127.0.0.1', 'localhost'], no = [...new Set([...(env.NO_PROXY ?? env.no_proxy ?? '').split(',').filter(Boolean), ...near])].join(',');
  return { ...env, ...address, NO_PROXY: no, no_proxy: no };
}

const own = process.platform !== 'win32';
/** The whole family: a shell starts npm, npm starts node. All of them have to go. It ends when they are gone. */
export function kill(child) {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
  const gone = new Promise((done) => { child.once('exit', done); setTimeout(done, 5000).unref(); });
  if (own) { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } return gone; }
  const killer = spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' }); return Promise.all([gone, new Promise((done) => { killer.on('close', done); killer.on('error', done); })]);
}
export const start = (command, options) => spawn(command, { shell: true, detached: own, stdio: ['ignore', 'pipe', 'pipe'], ...options });

/** Runs a command until it ends or patience does. */
export function execute(command, { env, cwd, patience = 30000 }) {
  return new Promise((done) => {
    const begin = performance.now(), child = start(command, { env, cwd }); let out = '', all = '', late = false;
    child.stdout.on('data', (piece) => { out += piece; all += piece; }); child.stderr.on('data', (piece) => { all += piece; });
    const timer = setTimeout(() => { late = true; kill(child); }, patience);
    child.on('error', (error) => { clearTimeout(timer); done({ code: null, end: 'refused', error, text: out, all, ms: performance.now() - begin }); });
    child.on('close', (code) => { clearTimeout(timer); done({ code, end: late ? 'patience' : 'end', text: out, all, ms: performance.now() - begin }); });
  });
}

/** Waits until somebody listens at that address. */
export async function ready(url, child, patience = 60000) {
  const { hostname, port, protocol } = new URL(url), begin = Date.now();
  while (Date.now() - begin < patience) {
    if (child.exitCode !== null) return false;
    if (await new Promise((done) => { const socket = net.connect(Number(port || (protocol === 'https:' ? 443 : 80)), hostname.replace(/^\[|\]$/g, '')); socket.on('connect', () => { socket.destroy(); done(true); }); socket.on('error', () => done(false)); socket.setTimeout(1000, () => { socket.destroy(); done(false); }); })) return true;
    await new Promise((done) => setTimeout(done, 150));
  }
  return false;
}

/** Is there still somebody at that port? */
export const alive = (url) => new Promise((done) => { const { hostname, port, protocol } = new URL(url); setTimeout(() => { const socket = net.connect({ host: hostname.replace(/^\[|\]$/g, ''), port: Number(port) || (protocol === 'https:' ? 443 : 80) }); socket.setTimeout(2000, () => { socket.destroy(); done(true); }); socket.on('connect', () => { socket.destroy(); done(true); }); socket.on('error', () => done(false)); }, 200); });
