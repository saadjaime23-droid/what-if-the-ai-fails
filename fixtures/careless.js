// A chat as it is usually written the first time.
import http from 'node:http';
http.createServer(async (request, response) => {
  let body = ''; for await (const piece of request) body += piece;
  const { message } = JSON.parse(body);
  try {
    const answer = await fetch(`${process.env.OPENAI_BASE_URL}/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: JSON.stringify({ model: 'gpt-6.1-terra', stream: true, messages: [{ role: 'user', content: message }] }) });
    if (!answer.ok) throw new Error((await answer.json()).error.message);
    response.writeHead(200, { 'Content-Type': 'text/plain' });
    let rest = '';
    for await (const piece of answer.body.pipeThrough(new TextDecoderStream())) {
      rest += piece; const events = rest.split('\n\n'); rest = events.pop();
      for (const event of events) if (event !== 'data: [DONE]') response.write(JSON.parse(event.slice(6)).choices?.[0]?.delta?.content ?? '');
    }
    response.end();
  } catch (error) { if (!response.headersSent) response.writeHead(500, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ error: error.message })); }
}).listen(Number(process.env.PORT), '127.0.0.1');
