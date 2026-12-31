// The pretend AI. It talks like OpenAI, Anthropic, Gemini and Ollama, and every day it has a different problem.
import http from 'node:http';
import { COMPLAINTS, chop, doorOf } from './doors.js';
import { HALF, PIECES } from './words.js';

const ERROR_PAGE = `<html>\r\n<head><title>502 Bad Gateway</title></head>\r\n<body>\r\n<center><h1>502 Bad Gateway</h1></center>\r\n</body>\r\n</html>\r\n`;
// The number of the request. The libraries read it, each one with its name.
const NUMBER = { 'x-request-id': 'req_pretend', 'request-id': 'req_pretend' };
const wait = (ms, signal) => new Promise((done) => { const timer = setTimeout(done, ms); signal?.addEventListener('abort', () => { clearTimeout(timer); done(); }, { once: true }); });

/** What there is to say today: the whole answer or the half of it, as prose or in the shape that they asked for. */
function plan(door, body, ending) {
  const wanted = door.wants(body), half = ending !== 'stop', all = wanted ? chop(JSON.stringify(wanted.value)) : PIECES;
  const parts = ending === 'refuse' || ending === 'empty' ? [] : half ? (wanted ? all.slice(0, Math.ceil(all.length / 2)) : HALF) : all;
  return { parts: wanted && half && parts.length === all.length ? [all.join('').slice(0, -3)] : parts, ending: ending === 'empty' ? 'stop' : ending, tool: wanted?.tool, shaped: Boolean(wanted) };
}

/**
 * Starts it. ai.today({ day, pace }) begins a day and forgets the calls of the one before; ai.calls are the requests of today.
 * Everything that it needs to know about who asks is in the headers: which library, which attempt, how long it is ready to wait.
 */
export async function open({ port = 0, host = '127.0.0.1' } = {}) {
  let day = 'fine', pace = 4, serving = false, calls = [], strange = [], over = new AbortController();
  const server = http.createServer(async (request, answer) => {
    let path; try { path = decodeURI(new URL(request.url, 'http://ai').pathname).replace(/\/+$/, ''); } catch { answer.writeHead(400).end(); return; }
    const chunks = [];
    try { for await (const chunk of request) chunks.push(chunk); } catch { return; }
    let body = {}; try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { /* Not for us. */ }
    const reply = (status, data, headers = {}) => { const text = typeof data === 'string' ? data : JSON.stringify(data); answer.writeHead(status, { 'Content-Type': typeof data === 'string' ? 'text/html' : 'application/json', 'Content-Length': Buffer.byteLength(text), ...NUMBER, ...headers }); answer.end(text); };
    const door = request.method === 'POST' ? doorOf(path) : null;
    if (!door) return small(request, path, body, reply, strange);

    const call = { at: performance.now(), path, door, body, headers: request.headers, streams: Boolean(door.streams(body, path)), sent: 0, of: 0, left: null };
    calls.push(call);
    const today = day, turn = calls.length, signal = over.signal, gone = new AbortController(), family = door.family;
    answer.on('close', () => { if (!answer.writableFinished) { call.left = performance.now() - call.at; gone.abort(); } });
    const complain = (kind, headers) => { const [status, data] = COMPLAINTS[kind][family]; reply(status, data, headers); };
    // The day ends. Whoever is still waiting gets a complaint that no library answers with another try.
    signal.addEventListener('abort', () => (answer.headersSent ? answer.destroy() : complain('long')), { once: true });
    if (today === 'rest') return complain('long', { 'x-should-retry': 'false' });

    if (today === 'busy' && (turn === 1 || (serving && turn % 2))) return complain('busy', family === 'gemini' ? {} : { 'retry-after': '1' });
    if (today === 'overloaded' || today === 'money' || today === 'key' || today === 'long') return complain(today);
    if (today === 'page') return reply(502, ERROR_PAGE);
    if (today === 'gone') return request.socket.destroy();
    if (today === 'silent') return; // The connection stays open. Nothing else happens.

    const ending = { limit: 'limit', refuses: 'refuse', empty: 'empty', stalls: 'none', cut: 'none', snaps: 'none', inside: 'error' }[today] ?? 'stop', what = plan(door, body, ending);
    call.shaped = what.shaped;
    if (call.streams) {
      const pieces = door.pieces(what, body, path); call.of = pieces.length;
      answer.writeHead(200, { 'Content-Type': door.type, 'Cache-Control': 'no-cache', ...NUMBER });
      for (const piece of pieces) { if (gone.signal.aborted || signal.aborted) return; answer.write(piece); call.sent++; await wait(today === 'leaves' ? 120 : pace, gone.signal); }
      if (gone.signal.aborted) return;
      if (today === 'stalls') return;
      if (today === 'snaps') return request.socket.destroy();
      return answer.end();
    }
    // Without a stream there is only one JSON. Its half is a broken JSON.
    if (today === 'inside') return reply(200, COMPLAINTS.overloaded[family][1]);
    const text = JSON.stringify(door.whole({ ...what, ending: ending === 'none' ? 'stop' : ending }, body, path)); call.of = 1;
    if (today === 'leaves') { await wait(6000, gone.signal); if (gone.signal.aborted) return; }
    if (ending !== 'none') { call.sent = 1; return reply(200, text, { 'Content-Type': 'application/json' }); }
    answer.writeHead(200, { 'Content-Type': 'application/json' }); answer.write(text.slice(0, Math.floor(text.length / 2)));
    await wait(30);
    if (today === 'stalls') return;
    if (today === 'snaps') return request.socket.destroy();
    answer.end();
  });
  server.keepAliveTimeout = 500; server.requestTimeout = 0; server.headersTimeout = 0; server.timeout = 0;
  await new Promise((done, fail) => { server.once('error', fail); server.listen(port, host, done); });
  return {
    port: server.address().port, url: `http://${host.includes(':') ? `[${host}]` : host}:${server.address().port}`,
    get calls() { return calls; }, get strange() { return strange; },
    today(next = 'fine', speed = 4, serve = false) { serving = serve; over.abort(); over = new AbortController(); day = next; pace = speed; calls = []; strange = []; },
    /** Between two days: the tries that are left from the last one end here, and do not count as calls of the next one. */
    async rest(ms) { this.today('rest'); await wait(ms); },
    close() { over.abort(); server.closeAllConnections(); return new Promise((done) => server.close(done)); },
  };
}

/** The other things that an app may ask: the list of models and the vectors. They are always well. */
function small(request, path, body, reply, strange) {
  const vector = (size) => Array.from({ length: size }, (_, i) => Math.sin(i + 1) / Math.sqrt(size / 2)), model = body.model ?? 'pretend';
  if (/\/embeddings$/.test(path) && request.method === 'POST' && !/\/api\//.test(path)) {
    const input = [].concat(body.input ?? ''), many = Array.isArray(body.input) && typeof body.input[0] !== 'number' ? input.length : 1, size = body.dimensions ?? (/large/.test(model) ? 3072 : 1536), values = vector(size);
    const value = body.encoding_format === 'base64' ? Buffer.from(Float32Array.from(values).buffer).toString('base64') : values;
    return reply(200, { object: 'list', data: Array.from({ length: many }, (_, index) => ({ object: 'embedding', index, embedding: value })), model, usage: { prompt_tokens: 9, total_tokens: 9 } });
  }
  if (/\/api\/embed$/.test(path)) return reply(200, { model, embeddings: [].concat(body.input ?? '').map(() => vector(768)), total_duration: 1e7, load_duration: 1e6, prompt_eval_count: 9 });
  if (/\/api\/embeddings$/.test(path)) return reply(200, { embedding: vector(768) });
  if (/\/api\/tags$/.test(path)) return reply(200, { models: [{ name: 'pretend:latest', model: 'pretend:latest', modified_at: new Date(0).toISOString(), size: 1, digest: '0', details: {} }] });
  if (/\/api\/show$/.test(path)) return reply(200, { modelfile: '', parameters: '', template: '', details: { family: 'pretend' }, model_info: {}, capabilities: ['completion', 'tools'] });
  if (/\/api\/version$/.test(path)) return reply(200, { version: '0.40.0' });
  if (/\/models$/.test(path)) return reply(200, { object: 'list', data: [{ id: 'pretend', object: 'model', created: 0, owned_by: 'nobody' }] });
  if (path && path !== '/' && request.method !== 'HEAD') strange.push(`${request.method} ${path}`);
  return reply(path === '' || path === '/' ? 200 : 404, path === '' || path === '/' ? 'Ollama is running' : { error: { message: `The pretend AI does not know ${path}`, type: 'invalid_request_error', param: null, code: 'unknown_url' } });
}
