// It answers little by little, asks the AI twice, compresses, and one error in the middle takes the whole app away.
import http from 'node:http';
import zlib from 'node:zlib';
const ask = (body, signal) => fetch(`${process.env.OPENAI_BASE_URL}/chat/completions`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-6.1-terra', messages: [{ role: 'user', content: 'hi' }], ...body }) });
http.createServer((request, response) => {
  const person = new AbortController(), zip = zlib.createGzip(); response.on('close', () => person.abort()); response.on('error', () => {});
  request.resume().on('end', async () => {
    try { await (await ask({ messages: [{ role: 'user', content: 'Is it a question?' }], max_tokens: 1 }, person.signal)).text(); } catch { /* The first one does not matter. */ }
    const reply = await ask({ stream: true }, person.signal); response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Content-Encoding': 'gzip' }); zip.pipe(response); let rest = '';
    try {
      for await (const piece of reply.body.pipeThrough(new TextDecoderStream())) { rest += piece; const events = rest.split('\n\n'); rest = events.pop(); for (const event of events) { if (event === 'data: [DONE]') continue; const json = JSON.parse(event.slice(6)); if (json.error) setTimeout(() => { throw new Error('nobody catches this'); }, 20); const words = json.choices?.[0]?.delta?.content; if (words) { zip.write(`data: ${JSON.stringify({ text: words })}\n\n`); zip.flush(); } } if (rest.includes('"error"')) break; }
    } catch (error) { if (person.signal.aborted) return; throw error; }
    await new Promise((done) => setTimeout(done, 60)); zip.end();
  });
}).listen(Number(process.env.PORT), '127.0.0.1');
