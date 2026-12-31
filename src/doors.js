// How each provider says things: the answer whole, the answer piece by piece, and the complaints.
import { KEY, SECRET, fill } from './words.js';

const id = (prefix) => `${prefix}_pretend4141`, now = () => Math.floor(Date.now() / 1000);
const sse = (data, event) => `${event ? `event: ${event}\n` : ''}data: ${typeof data === 'string' ? data : JSON.stringify(data)}\n\n`;
const line = (data) => `${JSON.stringify(data)}\n`;
const chop = (text, size = 12) => text.match(new RegExp(`[\\s\\S]{1,${size}}`, 'g')) ?? [];

// Every family has the same five parts: match (is this request for me), streams, wants (a shape instead of prose), whole (one JSON), pieces (a stream).
// A plan is { parts, ending, tool }: the words, how it ends (stop, limit, refuse, none, error) and, if they asked for one, the tool.
const openai = {
  family: 'openai', name: 'OpenAI', type: 'text/event-stream',
  match: (path) => /\/chat\/completions$/.test(path),
  streams: (body) => body.stream === true,
  wants(body) {
    const forced = body.tool_choice === 'required' ? body.tools?.[0]?.function : typeof body.tool_choice === 'object' && body.tool_choice?.function ? body.tools?.find((each) => each.function?.name === body.tool_choice.function.name)?.function : null;
    if (forced) return { tool: forced.name, value: fill(forced.parameters ?? {}) };
    const { type, json_schema: json } = body.response_format ?? {};
    return type === 'json_schema' ? { value: fill(json?.schema ?? {}) } : type === 'json_object' ? { value: { answer: 'marigold and lantern' } } : null;
  },
  ends: { stop: 'stop', limit: 'length', refuse: 'content_filter' },
  whole({ parts, ending, tool }, body) {
    const text = parts.join(''), calls = tool && ending !== 'refuse' ? [{ id: id('call'), type: 'function', function: { name: tool, arguments: text } }] : undefined;
    return { id: id('chatcmpl'), object: 'chat.completion', created: now(), model: body.model, choices: [{ index: 0, message: { role: 'assistant', content: calls ? null : ending === 'refuse' ? null : text, refusal: null, ...(calls && { tool_calls: calls }) }, logprobs: null, finish_reason: calls && ending === 'stop' ? 'tool_calls' : this.ends[ending] }], usage: { prompt_tokens: 9, completion_tokens: parts.length, total_tokens: 9 + parts.length } };
  },
  pieces({ parts, ending, tool }, body) {
    const chunk = (delta, reason = null) => sse({ id: id('chatcmpl'), object: 'chat.completion.chunk', created: now(), model: body.model, choices: [{ index: 0, delta, logprobs: null, finish_reason: reason }] }), out = [];
    out.push(chunk({ role: 'assistant', content: tool ? null : '', ...(tool && { tool_calls: [{ index: 0, id: id('call'), type: 'function', function: { name: tool, arguments: '' } }] }) }));
    for (const part of parts) out.push(chunk(tool ? { tool_calls: [{ index: 0, function: { arguments: part } }] } : { content: part }));
    if (ending === 'none') return out;
    if (ending === 'error') return [...out, sse({ error: { message: `The server had an error while processing your request (organization org-${SECRET}).`, type: 'server_error', param: null, code: 'server_error' } })];
    out.push(chunk({}, tool && ending === 'stop' ? 'tool_calls' : this.ends[ending]));
    if (body.stream_options?.include_usage) out.push(sse({ id: id('chatcmpl'), object: 'chat.completion.chunk', created: now(), model: body.model, choices: [], usage: { prompt_tokens: 9, completion_tokens: parts.length, total_tokens: 9 + parts.length } }));
    return [...out, sse('[DONE]')];
  },
};
const responses = {
  family: 'openai', name: 'OpenAI Responses', type: 'text/event-stream',
  match: (path) => /\/responses$/.test(path),
  streams: (body) => body.stream === true,
  wants(body) {
    const forced = body.tool_choice === 'required' ? body.tools?.find((each) => each.type === 'function') : body.tool_choice?.type === 'function' ? body.tools?.find((each) => each.name === body.tool_choice.name) : null;
    if (forced) return { tool: forced.name, value: fill(forced.parameters ?? {}) };
    const { type, schema } = body.text?.format ?? {};
    return type === 'json_schema' ? { value: fill(schema ?? {}) } : type === 'json_object' ? { value: { answer: 'marigold and lantern' } } : null;
  },
  item({ parts, ending, tool }, status) {
    const text = parts.join('');
    if (tool) return { type: 'function_call', id: id('fc'), call_id: id('call'), name: tool, arguments: text, status };
    return { type: 'message', id: id('msg'), status, role: 'assistant', content: ending === 'refuse' ? [{ type: 'refusal', refusal: 'I cannot help with that.' }] : [{ type: 'output_text', text, annotations: [], logprobs: [] }] };
  },
  shell: (body, status, output, more = {}) => ({ id: id('resp'), object: 'response', created_at: now(), status, error: null, incomplete_details: null, instructions: body.instructions ?? null, metadata: {}, model: body.model, output, parallel_tool_calls: true, previous_response_id: null, store: false, temperature: 1, text: body.text ?? { format: { type: 'text' } }, tool_choice: body.tool_choice ?? 'auto', tools: body.tools ?? [], top_p: 1, truncation: 'disabled', usage: status === 'in_progress' ? null : { input_tokens: 9, input_tokens_details: { cached_tokens: 0 }, output_tokens: 9, output_tokens_details: { reasoning_tokens: 0 }, total_tokens: 18 }, ...more }),
  whole(plan, body) { const short = plan.ending === 'limit'; return this.shell(body, short ? 'incomplete' : 'completed', [this.item(plan, short ? 'incomplete' : 'completed')], short ? { incomplete_details: { reason: 'max_output_tokens' } } : {}); },
  pieces(plan, body) {
    let n = 0; const out = [], say = (type, more) => out.push(sse({ type, sequence_number: n++, ...more }, type)), at = { output_index: 0, item_id: id(plan.tool ? 'fc' : 'msg') }, { parts, ending, tool } = plan;
    say('response.created', { response: this.shell(body, 'in_progress', []) });
    say('response.output_item.added', { output_index: 0, item: tool ? { ...this.item({ ...plan, parts: [] }, 'in_progress') } : { ...this.item(plan, 'in_progress'), content: [] } });
    if (tool) for (const part of parts) say('response.function_call_arguments.delta', { ...at, delta: part });
    else if (ending === 'refuse') { say('response.content_part.added', { ...at, content_index: 0, part: { type: 'refusal', refusal: '' } }); say('response.refusal.delta', { ...at, content_index: 0, delta: 'I cannot help with that.' }); say('response.refusal.done', { ...at, content_index: 0, refusal: 'I cannot help with that.' }); } else { say('response.content_part.added', { ...at, content_index: 0, part: { type: 'output_text', text: '', annotations: [], logprobs: [] } }); for (const part of parts) say('response.output_text.delta', { ...at, content_index: 0, delta: part, logprobs: [] }); }
    if (ending === 'none') return out;
    if (ending === 'error') { const message = `The server had an error while processing your request (organization org-${SECRET}).`; say('error', { code: 'server_error', message, param: null }); say('response.failed', { response: this.shell(body, 'failed', [], { error: { code: 'server_error', message } }) }); return out; }
    const short = ending === 'limit', status = short ? 'incomplete' : 'completed', item = this.item(plan, status);
    if (tool) say('response.function_call_arguments.done', { ...at, name: tool, arguments: parts.join('') }); else if (ending !== 'refuse') say('response.output_text.done', { ...at, content_index: 0, text: parts.join(''), logprobs: [] });
    if (!tool) say('response.content_part.done', { ...at, content_index: 0, part: item.content[0] });
    say('response.output_item.done', { output_index: 0, item });
    say(short ? 'response.incomplete' : 'response.completed', { response: this.whole(plan, body) });
    return out;
  },
};
const anthropic = {
  family: 'anthropic', name: 'Anthropic', type: 'text/event-stream',
  match: (path) => /\/messages$/.test(path),
  streams: (body) => body.stream === true,
  wants(body) {
    const { type, name } = body.tool_choice ?? {}, forced = type === 'tool' ? body.tools?.find((each) => each.name === name) : type === 'any' ? body.tools?.find((each) => each.input_schema) : null;
    if (forced) return { tool: forced.name, value: fill(forced.input_schema ?? {}) };
    const format = body.output_config?.format ?? body.output_format;
    return format?.type === 'json_schema' ? { value: fill(format.schema ?? {}) } : null;
  },
  ends: { stop: 'end_turn', limit: 'max_tokens', refuse: 'refusal' },
  shell: (body, content, reason) => ({ id: id('msg'), type: 'message', role: 'assistant', model: body.model, content, stop_reason: reason, stop_sequence: null, usage: { input_tokens: 9, output_tokens: 9, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } }),
  whole({ parts, ending, tool }, body) {
    const text = parts.join(''); let input = {};
    if (tool) { try { input = JSON.parse(text); } catch { /* The half of a JSON: it comes empty. */ } }
    return this.shell(body, ending === 'refuse' || (!text && !tool) ? [] : [tool ? { type: 'tool_use', id: id('toolu'), name: tool, input } : { type: 'text', text }], tool && ending === 'stop' ? 'tool_use' : this.ends[ending]);
  },
  pieces({ parts, ending, tool }, body) {
    const out = [], say = (data) => out.push(sse(data, data.type));
    say({ type: 'message_start', message: this.shell(body, [], null) });
    if (parts.length || tool) say({ type: 'content_block_start', index: 0, content_block: tool ? { type: 'tool_use', id: id('toolu'), name: tool, input: {} } : { type: 'text', text: '' } });
    say({ type: 'ping' });
    for (const part of parts) say({ type: 'content_block_delta', index: 0, delta: tool ? { type: 'input_json_delta', partial_json: part } : { type: 'text_delta', text: part } });
    if (ending === 'none') return out;
    if (ending === 'error') { say({ type: 'error', error: { type: 'overloaded_error', message: `Overloaded (organization org-${SECRET})` } }); return out; }
    if (parts.length || tool) say({ type: 'content_block_stop', index: 0 });
    say({ type: 'message_delta', delta: { stop_reason: tool && ending === 'stop' ? 'tool_use' : this.ends[ending], stop_sequence: null }, usage: { output_tokens: parts.length } });
    say({ type: 'message_stop' });
    return out;
  },
};
const gemini = {
  family: 'gemini', name: 'Gemini', type: 'text/event-stream',
  match: (path) => /:(stream)?generateContent$/i.test(path),
  streams: (body, path) => /:streamGenerateContent$/.test(path),
  wants(body) {
    const forced = body.toolConfig?.functionCallingConfig?.mode === 'ANY' ? body.tools?.flatMap((each) => each.functionDeclarations ?? [])[0] : null;
    if (forced) return { tool: forced.name, value: fill(forced.parametersJsonSchema ?? forced.parameters ?? {}) };
    const { responseMimeType: kind, responseJsonSchema: json, responseSchema: old } = body.generationConfig ?? {};
    return kind === 'application/json' ? { value: fill(json ?? old ?? { type: 'object', properties: { answer: {} } }) } : null;
  },
  ends: { stop: 'STOP', limit: 'MAX_TOKENS', refuse: 'SAFETY' },
  one(part, reason, tool) {
    let args = {}; if (tool) { try { args = JSON.parse(part); } catch { /* Half. */ } }
    return { candidates: [{ ...(part !== null && { content: { parts: [tool ? { functionCall: { name: tool, args } } : { text: part }], role: 'model' } }), ...(reason && { finishReason: reason }), index: 0 }], usageMetadata: { promptTokenCount: 9, candidatesTokenCount: 9, totalTokenCount: 18 }, modelVersion: 'pretend', responseId: id('r') };
  },
  whole({ parts, ending, tool }) { return this.one(ending === 'refuse' ? null : parts.join(''), this.ends[ending], tool); },
  pieces({ parts, ending, tool }) {
    const out = tool ? (ending === 'none' || ending === 'error' ? [] : [sse(this.one(parts.join(''), this.ends[ending], tool))]) : parts.map((part) => sse(this.one(part)));
    if (ending === 'none' || (tool && ending !== 'error')) return out;
    if (ending === 'error') return [...out, sse({ error: { code: 503, message: `The model is overloaded (organization org-${SECRET}).`, status: 'UNAVAILABLE' } })];
    return [...out, sse(this.one(ending === 'refuse' ? null : '', this.ends[ending]))];
  },
};
const ollama = {
  family: 'ollama', name: 'Ollama', type: 'application/x-ndjson',
  match: (path) => /\/api\/(chat|generate)$/.test(path),
  streams: (body) => body.stream !== false,
  wants: (body) => (body.format === 'json' ? { value: { answer: 'marigold and lantern' } } : body.format && typeof body.format === 'object' ? { value: fill(body.format) } : null),
  ends: { stop: 'stop', limit: 'length', refuse: 'stop' },
  one: (body, path, text, more) => ({ model: body.model, created_at: new Date().toISOString(), ...(/generate$/.test(path) ? { response: text } : { message: { role: 'assistant', content: text } }), ...more }),
  last: (reason) => ({ done: true, done_reason: reason, total_duration: 1e9, load_duration: 1e6, prompt_eval_count: 9, prompt_eval_duration: 1e8, eval_count: 9, eval_duration: 9e8 }),
  whole({ parts, ending }, body, path) { return this.one(body, path, parts.join(''), this.last(this.ends[ending])); },
  pieces({ parts, ending }, body, path) {
    const out = parts.map((part) => line(this.one(body, path, part, { done: false })));
    if (ending === 'none') return out;
    if (ending === 'error') return [...out, line({ error: `an error was encountered while running the model: unexpected EOF (organization org-${SECRET})` })];
    return [...out, line(this.one(body, path, '', this.last(this.ends[ending])))];
  },
};
export const DOORS = [openai, responses, anthropic, gemini, ollama];
export const doorOf = (path) => DOORS.find((door) => door.match(path)) ?? null;
export { chop, sse };

const say = {
  openai: (status, type, code, message) => [status, { error: { message, type, param: null, code } }],
  anthropic: (status, type, code, message) => [status, { type: 'error', error: { type, message }, request_id: id('req') }],
  gemini: (status, type, code, message) => [status, { error: { code: status, message, status: type } }],
  ollama: (status, type, code, message) => [status, { error: message }],
};
const why = `(organization org-${SECRET})`;
/** What each one answers on a bad day: [status, body]. */
export const COMPLAINTS = {
  busy: { openai: say.openai(429, 'tokens', 'rate_limit_exceeded', `Rate limit reached. Please try again in 1s. ${why}`), anthropic: say.anthropic(429, 'rate_limit_error', null, `This request would exceed your rate limit. ${why}`), gemini: say.gemini(429, 'RESOURCE_EXHAUSTED', null, `Resource has been exhausted. ${why}`), ollama: say.ollama(503, null, null, `server busy, please try again. ${why}`) },
  overloaded: { openai: say.openai(503, 'service_unavailable_error', 'server_is_overloaded', `The engine is currently overloaded. ${why}`), anthropic: say.anthropic(529, 'overloaded_error', null, `Overloaded ${why}`), gemini: say.gemini(503, 'UNAVAILABLE', null, `The model is overloaded. ${why}`), ollama: say.ollama(500, null, null, `model runner has unexpectedly stopped ${why}`) },
  money: { openai: say.openai(429, 'insufficient_quota', 'insufficient_quota', `You exceeded your current quota. ${why}`), anthropic: say.anthropic(400, 'invalid_request_error', null, `Your credit balance is too low. ${why}`), gemini: say.gemini(402, 'RESOURCE_EXHAUSTED', null, `Your prepayment credits are depleted. ${why}`), ollama: say.ollama(402, null, null, `this model needs a subscription ${why}`) },
  key: { openai: say.openai(401, 'invalid_request_error', 'invalid_api_key', `Incorrect API key provided: sk-proj-${KEY}. ${why}`), anthropic: say.anthropic(401, 'authentication_error', null, `invalid x-api-key ${why}`), gemini: say.gemini(400, 'INVALID_ARGUMENT', null, `API key not valid. ${why}`), ollama: say.ollama(401, null, null, `unauthorized ${why}`) },
  long: { openai: say.openai(400, 'invalid_request_error', 'context_length_exceeded', `This model's maximum context length is 128000 tokens. ${why}`), anthropic: say.anthropic(400, 'invalid_request_error', null, `prompt is too long: 214141 tokens > 200000 maximum ${why}`), gemini: say.gemini(400, 'INVALID_ARGUMENT', null, `The input token count exceeds the maximum number of tokens allowed. ${why}`), ollama: say.ollama(400, null, null, `the input length exceeds the context length ${why}`) },
};
