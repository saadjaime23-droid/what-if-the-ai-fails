<div align="center">

# what-if-the-ai-fails

**What do people see when the AI behind your app fails?**

One day it will be down, slow, out of credit, or it will stop mid-word. This tool takes the place of the AI, fails in 16 ways, one at a time, and tells you who is left waiting, who reads half an answer without knowing it, and how to fix it.

[**See the card**](https://saadjaime23-droid.github.io/what-if-the-ai-fails/) · [Español](README.es.md)

![A safety card like the ones in airplanes, with sixteen drawings of a robot and a person. For each library, red marks show the days when people don't know what is happening. With the cure, all of them turn green](docs/demo.gif)

</div>

```sh
npx github:saadjaime23-droid/what-if-the-ai-fails http://localhost:3000/api/chat \
  --body '{"message":"hi"}' --start "npm run dev"
```

You need Node.js 20 or newer. Your app can be in any language. There are no keys and nothing to pay, because nobody talks to the real AI.

![The report of a chat written like most first examples. 7 of 16 bad days fall on the person who asks: it never answers and it stops in the middle leave them waiting, three days give half an answer or nothing with no error, and when the person leaves the AI goes on](docs/report.svg)

## What it does

It starts your app pointing to a pretend AI instead of the real one. It asks once on a good day, to learn how your app answers. Then the pretend AI breaks, and it asks again:

| | |
|---|---|
| **It says no** | too many requests, once · it is down · there is no money left · the key does not work · the text is too long · a proxy answers with an HTML page |
| **It goes quiet** | it hangs up · it never answers · it stops in the middle |
| **It lies** | the answer ends too soon, as if that were all · an error in the middle, after status 200 · `max_tokens` · the safety filter · an empty answer |
| **The person leaves** | does your app tell the AI to stop, or do you pay for the whole answer? |

The pretend AI speaks like OpenAI (chat completions and responses), Anthropic, Gemini and Ollama, and like everything that imitates them. It answers with tools and JSON schemas when your app asks for them, and embeddings always work, so an app that searches before it answers gets to the answer.

### An app that is already running

Start it yourself, pointing to the pretend AI, and leave out `--start`:

```sh
OPENAI_BASE_URL=http://127.0.0.1:4141/v1 npm run dev
npx github:saadjaime23-droid/what-if-the-ai-fails localhost:3000/api/chat --body '{"message":"hi"}'
```

`ANTHROPIC_BASE_URL`, `GOOGLE_GEMINI_BASE_URL` and `OLLAMA_HOST` go without the `/v1`. If your app is in Docker, add `--host 0.0.0.0` and use `host.docker.internal`. If the address is written in your code, change it there.

### A script or an agent

```sh
npx github:saadjaime23-droid/what-if-the-ai-fails -- python my_agent.py
```

It runs once for each day. Exiting with an error code is fine. Exiting with 0 and half of the text is not.

### To see it with your own eyes

```sh
npx github:saadjaime23-droid/what-if-the-ai-fails --serve stalls
```

The pretend AI stays there, having that day, while you use your app in the browser.

### In your tests

It exits with 1 when somebody would be left without knowing, or would see your key or your code, so you can run it in CI. `--patience 10` is how many seconds you find acceptable, and `--only cut,limit,silent` picks the days.

## What each library does by itself

Measured with the real libraries, each one used as in its quickstart, on Linux with Node.js 22 and Python 3.13. In bold, what falls on the person. The last column is with `node:http` and with FastAPI.

<!-- table -->
|  | It is down | It never answers | It stops in the middle | It ends too soon | `max_tokens` | The person leaves |
|---|---|---|---|---|---|---|
| OpenAI, JavaScript 7.83.0 | error, 3 calls | **15 min** | **5 min** | **half, no error** | **half, no error** | **the AI goes on** |
| OpenAI (responses), JavaScript 7.83.0 | error, 3 calls | **15 min** | **5 min** | **half, no error** | **half, no error** | **the AI goes on** |
| Anthropic, JavaScript 1.25.0 | error, 3 calls | **15 min** | **5 min** | **half, no error** | **half, no error** | **the AI goes on** |
| Vercel AI SDK (`textStream`), JavaScript 7.1.23 | **nothing, no error** | **15 min** | **5 min** | **half, no error** | **half, no error** | **the AI goes on** |
| LangChain, JavaScript 1.9.1 | **error, 7 calls, in 86 s** | **37 min** | **5 min** | **half, no error** | **half, no error** | **the AI goes on** |
| Google, JavaScript 3.12.0 | error, 1 call | **more than 66 min** | **more than 66 min** | **half, no error** | **half, no error** | **the AI goes on** |
| Ollama, JavaScript 0.6.4 | error, 1 call | **5 min** | **5 min** | error, 1 call | **half, no error** | **the AI goes on** |
| OpenAI, Python 3.77.0 | error, 3 calls | **30 min** | **10 min** | **half, no error** | **half, no error** | the AI stops |
| OpenAI (responses), Python 3.77.0 | error, 3 calls | **30 min** | **10 min** | **half, no error** | **half, no error** | the AI stops |
| Anthropic, Python 2.25.0 | error, 3 calls | **30 min** | **5 min** | **half, no error** | **half, no error** | the AI stops |
| LangChain, Python 1.8.11 | error, 3 calls | **2 min** | **2 min** | **half, no error** | **half, no error** | the AI stops |
| Google, Python 3.12.0 | error, 1 call | **more than 66 min** | **more than 66 min** | **half, no error** | **half, no error** | the AI stops |
| Ollama, Python 0.6.5 | error, 1 call | **more than 66 min** | **more than 66 min** | **half, no error** | **half, no error** | the AI stops |
| LiteLLM, Python 1.116.0 | error, 3 calls | **30 min** | **10 min** | error, 1 call | **half, no error** | the AI stops |
<!-- /table -->

What we did not expect:

- **None of them complains about half an answer.** `max_tokens`, the safety filter and an empty answer come through as normal answers. The only sign is `finish_reason`, and you have to look for it.
- **Three of them have no limit at all**: Google in JavaScript and in Python, and Ollama in Python. After an hour and six minutes they were still waiting, and we stopped looking. LangChain in Python waits two minutes with `astream`, and with `stream` it also passed the hour.
- **In JavaScript, the `timeout` ends with the first byte.** If the AI stops in the middle, it is Node.js that hangs up, five minutes later. In Bun, Deno or Workers nobody does it for you. In Python, the same number counts for each silence.
- **With the Vercel AI SDK, `textStream` silently drops errors.** When the AI is down, the loop ends normally with no words. The errors are in `stream` and in `onError`. And `timeout.firstChunkMs` only starts counting once the provider has answered, so it does not help when it never does (7.1).
- **LangChain for JavaScript asks 7 times**, and waits more each time.

The whole table, with every day, is in [`measure/results.json`](measure/results.json). A test repeats it every Monday with the latest versions.

## The cure

[`cures/`](cures) has a file for each library: [OpenAI](cures/openai.js), [Anthropic](cures/anthropic.js), [Vercel AI SDK](cures/vercel.js), [LangChain](cures/langchain.js), [Google](cures/google.js) and [Ollama](cures/ollama.js) for JavaScript, and [OpenAI](cures/openai.py), [Anthropic](cures/anthropic.py), [LangChain](cures/langchain.py), [Google](cures/google.py), [Ollama](cures/ollama.py) and [LiteLLM](cures/litellm.py) for Python. Each one decides how long is too long, looks at how the answer ends and stops the AI when the person leaves. Each one passes every day with the real library.

The report tells you which one is yours, and `--cure` prints it.

`answer` raises an error when the answer is not whole. What the person reads is up to you. In Python, each file brings `told`, which does this. In JavaScript:

```js
const gone = new AbortController();
res.on('close', () => gone.abort());
try {
  await answer(messages, (text) => res.write(text), gone.signal);
} catch (error) {
  console.error(error);
  res.write('\n\nThe answer is not complete. Please try again.');
}
res.end();
```

## What it does not do

- It does not judge how good the answers of your AI are.
- It looks at what your app sends, not at what your page shows. If the app says that something went wrong, use `--serve` to check that the page says it too.
- If the words of the AI do not go back to whoever asks (a job that runs alone, for example), it can only judge errors, time and calls. It tells you when that happens.
- It is for an app on your computer or in a test environment. Do not run it against production.

## Contributing

[`CONTRIBUTING.md`](CONTRIBUTING.md) says where everything is. The most helpful thing you can add is another library, measured, with its cure.

MIT. The typeface is [B612](https://github.com/polarsys/b612), made for cockpit screens, under the SIL Open Font License.
