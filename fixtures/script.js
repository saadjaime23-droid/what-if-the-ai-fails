// A script: it asks and it writes the answer.
const answer = await fetch(`${process.env.OPENAI_BASE_URL}/chat/completions`, { method: 'POST', body: JSON.stringify({ model: 'gpt-6.1-terra', messages: [{ role: 'user', content: 'hi' }] }) });
console.log((await answer.json()).choices[0].message.content);
