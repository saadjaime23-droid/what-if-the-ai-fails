// The same chat, with somebody who thought of the bad days.
import http from 'node:http';
const PATIENCE = 700;
async function answer(message, show, person, again = 1) {
  const silence = new AbortController(); let alarm = setTimeout(() => silence.abort(), PATIENCE), why = null, text = '';
  try {
    const reply = await fetch(`${process.env.OPENAI_BASE_URL}/chat/completions`, { method: 'POST', signal: AbortSignal.any([person, silence.signal]), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-6.1-terra', stream: true, messages: [{ role: 'user', content: message }] }) });
    if (reply.status === 429 && again) { await reply.arrayBuffer(); await new Promise((done) => setTimeout(done, 50)); return answer(message, show, person, 0); }
    if (!reply.ok) throw new Error(`status ${reply.status}`);
    let rest = '';
    for await (const piece of reply.body.pipeThrough(new TextDecoderStream())) {
      clearTimeout(alarm); alarm = setTimeout(() => silence.abort(), PATIENCE);
      rest += piece; const events = rest.split('\n\n'); rest = events.pop();
      for (const event of events) if (event !== 'data: [DONE]') { const [choice] = JSON.parse(event.slice(6)).choices ?? []; why = choice?.finish_reason ?? why; const words = choice?.delta?.content ?? ''; if (words) show(words); text += words; }
    }
  } finally { clearTimeout(alarm); }
  if (why !== 'stop' || !text) throw new Error(`it ended with ${why}`);
}
http.createServer(async (request, response) => {
  let body = ''; for await (const piece of request) body += piece;
  const person = new AbortController(); response.on('close', () => person.abort());
  response.writeHead(200, { 'Content-Type': 'text/event-stream' });
  try { await answer(JSON.parse(body).message, (text) => response.write(`data: ${JSON.stringify({ text })}\n\n`), person.signal); } catch { response.write(`data: ${JSON.stringify({ error: 'The answer was cut. Try again.' })}\n\n`); }
  response.end();
}).listen(Number(process.env.PORT), '127.0.0.1');
