// Nobody catches the errors here, so one of them takes the whole app away.
import http from 'node:http';
http.createServer((request, response) => {
  request.resume().on('end', async () => {
    const answer = await fetch(`${process.env.ANTHROPIC_BASE_URL}/v1/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': 'x' }, body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 100, messages: [{ role: 'user', content: 'hi' }] }) });
    response.end(JSON.stringify({ answer: (await answer.json()).content[0].text }));
  });
}).listen(Number(process.env.PORT), '127.0.0.1');
