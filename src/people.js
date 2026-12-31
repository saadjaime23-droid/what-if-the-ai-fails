// The libraries that people use to talk to the AI. They say who they are in the headers. What they do by themselves was measured with this same tool.
const agent = (test) => (headers) => test.test(headers['user-agent'] ?? '');
const minutes = (n) => n * 60;

// Infinity: after more than an hour it was still there.
// tries: how many times it asks when the AI is down. silent, stalls: seconds until it lets go of an AI that never answers, or that stops in the middle.
export const PEOPLE = {
  'vercel-js': { name: 'the Vercel AI SDK', is: agent(/\bai-sdk|^ai\/\d/), cure: 'vercel.js', tries: 3, silent: minutes(15), stalls: minutes(5) },
  'langchain-js': { name: 'LangChain for JavaScript', is: agent(/^langchainjs/i), cure: 'langchain.js', tries: 7, silent: minutes(37), stalls: minutes(5) },
  'agents-js': { name: 'the OpenAI Agents SDK for JavaScript', is: agent(/^Agents\/JavaScript/), cure: 'openai-responses.js', tries: 3, silent: minutes(15), stalls: minutes(5) },
  'agents-py': { name: 'the OpenAI Agents SDK for Python', is: agent(/^Agents\/Python/), cure: 'openai-responses.py', tries: 3, silent: minutes(30), stalls: minutes(10) },
  'pydantic-py': { name: 'Pydantic AI', is: agent(/^pydantic-ai/), cure: 'openai.py', tries: 3, silent: minutes(30), stalls: minutes(10) },
  'openai-js': { name: 'the OpenAI library for JavaScript', is: agent(/^(Async)?OpenAI\/JS/), cure: 'openai.js', tries: 3, silent: minutes(15), stalls: minutes(5) },
  'openai-py': { name: 'the OpenAI library for Python', is: agent(/^(Async)?OpenAI\/Python/), cure: 'openai.py', tries: 3, silent: minutes(30), stalls: minutes(10) },
  'anthropic-js': { name: 'the Anthropic library for JavaScript', is: agent(/^(Async)?Anthropic\/JS/), cure: 'anthropic.js', tries: 3, silent: minutes(15), stalls: minutes(5) },
  'anthropic-py': { name: 'the Anthropic library for Python', is: agent(/^(Async)?Anthropic\/Python/), cure: 'anthropic.py', tries: 3, silent: minutes(30), stalls: minutes(5) },
  'google-js': { name: 'the Google library for JavaScript', is: (headers) => /google-genai-sdk.*gl-node/.test(headers['x-goog-api-client'] ?? headers['user-agent'] ?? ''), cure: 'google.js', tries: 1, silent: Infinity, stalls: Infinity },
  'google-py': { name: 'the Google library for Python', is: (headers) => /google-genai-sdk.*gl-python/.test(headers['x-goog-api-client'] ?? headers['user-agent'] ?? ''), cure: 'google.py', tries: 1, silent: Infinity, stalls: Infinity },
  'ollama-js': { name: 'the Ollama library for JavaScript', is: agent(/^ollama-js/), cure: 'ollama.js', tries: 1, silent: minutes(5), stalls: minutes(5) },
  'ollama-py': { name: 'the Ollama library for Python', is: agent(/^ollama-python/), cure: 'ollama.py', tries: 1, silent: Infinity, stalls: Infinity },
};

/** Who asks: { key, name, cure, … }, or what can be said of somebody unknown. */
export function whoIs(call) {
  const { headers, door } = call, key = Object.keys(PEOPLE).find((each) => PEOPLE[each].is(headers));
  if (!key) return { key: null, name: null, agent: headers['user-agent'] ?? null, python: /python|httpx|aiohttp/i.test(headers['user-agent'] ?? '') };
  const person = PEOPLE[key], responses = door.name === 'OpenAI Responses' && /^openai\.(js|py)$/.test(person.cure);
  return { key, ...person, cure: responses ? person.cure.replace('openai', 'openai-responses') : person.cure, python: person.cure.endsWith('.py') };
}

/** How many layers insist: the library tries `tries` times, and something above it repeats all that `rounds` times. */
export function insistence(calls) {
  const counts = calls.map((call) => call.headers['x-stainless-retry-count']).filter((each) => each !== undefined).map(Number);
  if (!counts.length) return { calls: calls.length, tries: null, rounds: null };
  return { calls: calls.length, tries: Math.max(...counts) + 1, rounds: counts.filter((each) => each === 0).length };
}
