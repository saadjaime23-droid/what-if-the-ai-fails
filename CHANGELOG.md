# Changes

## 1.0.1

- An app that goes down in the middle of its answer counts as down, and is started again for the next day.
- Showing the API key or a stack trace to the person makes it exit with 1. It finds stack traces inside of JSON too.
- A 200 with other words, like "Done", is a question for you and not a good mark.
- With several calls to the AI, looks at the one that was open when the person left. Understands compressed streams.
- The errors of OpenAI (503) and Gemini (402 when the credit ends) are the ones of December 2026. All the answers carry a request number.
- The cures: models that are still on, 12 seconds of patience, a signal that is optional, and in Python, what to say to the person.
- `--start` with any free port, `--serve busy` more than once, and clearer mistakes in the command.

## 1.0.0

- Takes the place of OpenAI (chat and responses), Anthropic, Gemini and Ollama, whole or in pieces, with tools and with JSON schemas.
- Fails in 16 ways and says what reached the person: an error, half of an answer, nothing, or a very long wait.
- Tries apps that answer to a request, and also programs, scripts and agents.
- Counts how many times one question asks the AI, and who repeats it.
- Sees keys, account numbers and code that end up in front of the person.
- A cure for 14 libraries of JavaScript and Python, tried every week against the real ones.
