# Contributing

Issues and pull requests are welcome in English or Spanish.

```sh
npm test            # nothing to install, no key needed
npm run build       # the website, in site/
cd measure && npm install && pip install -r requirements.txt && node run.mjs --check   # with the real libraries
```

## Where things are

| | |
|---|---|
| [`src/days.js`](src/days.js) | The bad days |
| [`src/ai.js`](src/ai.js) | The pretend AI, and what it does on each day |
| [`src/doors.js`](src/doors.js) | How OpenAI, Anthropic, Gemini and Ollama say things, whole and in pieces |
| [`src/judge.js`](src/judge.js) | What reached the person, in one word |
| [`src/people.js`](src/people.js) | The libraries: how they say who they are, and what they do by themselves |
| [`cures/`](cures) | One file for each library that holds on every day |
| [`measure/`](measure) | The bench with the real libraries. It writes `measure/results.json`, and the page and the table of the README come from there |

## Add a library

1. In `measure/apps.mjs` or `measure/apps.py`, write the question as its first example does it, with nothing more.
2. Write its cure in `cures/`. It is a file that somebody can copy and use, and it has to hold on every day.
3. Run the bench and send what it says, also if it looks good.

## The one rule

What this project says about somebody else's library was measured, with its version next to it. Nothing comes from memory.
