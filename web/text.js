export const REPO = 'https://github.com/saadjaime23-droid/what-if-the-ai-fails', SITE = 'https://saadjaime23-droid.github.io/what-if-the-ai-fails/';
// The libraries of the page, as they are called in measure/results.json.
export const LIBRARIES = { JavaScript: [['openai-js', 'OpenAI'], ['anthropic-js', 'Anthropic'], ['vercel-js', 'Vercel AI SDK'], ['langchain-js', 'LangChain'], ['google-js', 'Google'], ['ollama-js', 'Ollama']], Python: [['openai-py', 'OpenAI'], ['anthropic-py', 'Anthropic'], ['langchain-py', 'LangChain'], ['google-py', 'Google'], ['ollama-py', 'Ollama'], ['litellm-py', 'LiteLLM']] };

export const en = {
  title: 'What if the AI fails? See what your users see', heading: 'What if the AI fails?', other: 'Español', copy: 'Copy', copied: 'Copied',
  description: 'What do people see when the AI behind your app fails? A tool that takes the place of OpenAI, Anthropic, Gemini or Ollama, breaks in 16 ways, and shows who is left waiting and who reads half an answer.',
  lead: 'Your app works because the AI answers. One day it will be down, or it will stop in the middle of a word. This tool takes its place, fails in 16 ways, and shows you what people see.',
  card: {
    label: 'What each library does on each bad day', library: 'Library', way: 'How it is used', asis: 'As it comes', cured: 'With the cure',
    status: (bad, name, cured) => (cured ? `${name}, with the cure: people always know what happens.` : `${name}, as it comes: on ${bad} of these days people do not know what happens.`),
    does: {
      recovers: 'It asks again, and nobody notices.', says: 'It gives an error, and you can tell the person.', tries: (n) => `It asks ${n} times and gives an error.`, slow: (n, time) => `It asks ${n} times before it gives an error: ${time}.`,
      waits: (time) => `The person waits ${time}.`, forever: 'The person waits forever.', half: 'Half of the answer, and no error.', blank: 'Nothing, and no error.', keeps: 'The AI goes on, and you pay for it.', stops: 'The AI stops writing too.', none: 'This does not happen with Ollama.',
      cured: { silent: 'It gives up soon, and it says so.', stalls: 'It gives up soon, and it says so.', cut: 'It knows that it is not whole.', limit: 'It knows that it is not whole.', refuses: 'It knows that there is no answer.', empty: 'It knows that there is no answer.' },
    },
    time: (s) => (s < 90 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`), more: (s) => `more than ${Math.floor(s / 60)} minutes`,
    note: 'Measured with the real libraries, used as in their first example.', data: 'See the numbers',
  },
  days: null,
  ask: {
    heading: 'Try it on your app', text: 'It starts your app with the pretend AI in the place of the real one, asks it a question 18 times and tells you what came back. It takes some two minutes, it needs no key and it costs nothing.', script: 'A program, a script or an agent works too:', out: 'This is a chat written like most first examples, with the OpenAI library:',
    need: 'You need Node.js, and your app can be in any language. It speaks like OpenAI, Anthropic, Gemini and Ollama.',
  },
  waits: { heading: 'How long is “it never answers”?', text: 'If the AI takes the question and says nothing, this is how long each library waits before it gives up. Nobody changed anything: it is what you have if you never thought about it.' },
  cure: { heading: 'The cure', text: 'A whole file for each library. It decides how long is too long, looks at how the answer ends and stops the AI when the person leaves. Each one is tried on these days with the real library, every week.', open: 'See it on GitHub', choose: 'Choose a library in the card and it changes here.' },
  how: { heading: 'What it looks at', steps: [['Did the answer arrive whole?', 'The pretend AI says a text with ten words that nobody else would say. The last one that arrives tells how much the person read.'], ['Does anybody say it?', 'Half an answer with an error is fine. Half an answer that looks whole is not: the person will believe it.'], ['How many times did it ask?', 'The library tries three times. If something above it tries three times too, one question makes nine calls.'], ['What did the person see?', 'The end of your API key, the number of your account and the insides of your code should not be in the answer.']] },
  foot: 'Free and open source, with the MIT license.', code: 'See the code on GitHub', made: 'Made in Mexico by Jaime Saad.',
};
export const es = {
  title: '¿Y si la IA falla? Mira lo que ven tus usuarios', heading: '¿Y si la IA falla?', other: 'English', copy: 'Copiar', copied: 'Copiado',
  description: '¿Qué ven las personas cuando falla la IA de tu app? Una herramienta que se pone en el lugar de OpenAI, Anthropic, Gemini u Ollama, falla de 16 maneras y te enseña quién se queda esperando y quién lee media respuesta.',
  lead: 'Tu app funciona porque la IA contesta. Un día se va a caer, o se va a callar a media palabra. Esta herramienta se pone en su lugar, falla de 16 maneras y te enseña lo que ven las personas.',
  card: {
    label: 'Qué hace cada librería en cada día malo', library: 'Librería', way: 'Cómo se usa', asis: 'Como viene', cured: 'Con la cura',
    status: (bad, name, cured) => (cured ? `${name}, con la cura: las personas siempre saben qué pasa.` : `${name}, como viene: en ${bad} de estos días las personas no saben qué pasa.`),
    does: {
      recovers: 'Vuelve a preguntar y nadie se entera.', says: 'Da un error, y tú puedes avisarle a la persona.', tries: (n) => `Pregunta ${n} veces y da un error.`, slow: (n, time) => `Pregunta ${n} veces antes de dar un error: ${time}.`,
      waits: (time) => `La persona espera ${time}.`, forever: 'La persona espera para siempre.', half: 'Media respuesta, y ningún error.', blank: 'Nada, y ningún error.', keeps: 'La IA sigue escribiendo, y tú la pagas.', stops: 'La IA también deja de escribir.', none: 'Esto no pasa con Ollama.',
      cured: { silent: 'Se rinde pronto, y lo dice.', stalls: 'Se rinde pronto, y lo dice.', cut: 'Sabe que no está completa.', limit: 'Sabe que no está completa.', refuses: 'Sabe que no hay respuesta.', empty: 'Sabe que no hay respuesta.' },
    },
    time: (s) => (s < 90 ? `${Math.round(s)} segundos` : `${Math.round(s / 60)} minutos`), more: (s) => `más de ${Math.floor(s / 60)} minutos`,
    note: 'Medido con las librerías reales, usadas como en su primer ejemplo.', data: 'Ver los números',
  },
  days: { busy: 'Demasiadas preguntas, una vez', overloaded: 'Está caída', money: 'Se acabó el dinero', key: 'La clave no sirve', page: 'Una página de error', gone: 'Cuelga', silent: 'Nunca contesta', stalls: 'Se calla a la mitad', cut: 'La respuesta acaba antes', snaps: 'Se corta la línea', inside: 'Un error a la mitad', limit: 'Se le acaba el espacio', refuses: 'Dice que no', empty: 'No dice nada', long: 'El texto es muy largo', leaves: 'La persona se va' },
  ask: {
    heading: 'Pruébala en tu app', text: 'Arranca tu app con la IA de mentira en el lugar de la real, le hace una pregunta 18 veces y te dice qué regresó. Tarda unos dos minutos, no necesita clave y no cuesta nada.', script: 'También sirve para un programa, un script o un agente:', out: 'Esto es un chat escrito como casi todos los primeros ejemplos, con la librería de OpenAI. La herramienta habla en inglés:',
    need: 'Necesitas Node.js, y tu app puede estar en cualquier lenguaje. Habla como OpenAI, Anthropic, Gemini y Ollama.',
  },
  waits: { heading: '¿Cuánto es “nunca contesta”?', text: 'Si la IA recibe la pregunta y no dice nada, esto espera cada librería antes de rendirse. Nadie cambió nada: es lo que tienes si nunca lo pensaste.' },
  cure: { heading: 'La cura', text: 'Un archivo completo para cada librería. Decide cuánto es demasiado, se fija en cómo termina la respuesta y calla a la IA cuando la persona se va. Cada uno se prueba en estos días con la librería real, todas las semanas.', open: 'Verla en GitHub', choose: 'Escoge una librería en la tarjeta y aquí cambia.' },
  how: { heading: 'En qué se fija', steps: [['¿Llegó completa?', 'La IA de mentira dice un texto con diez palabras que nadie más diría. La última que llega dice cuánto leyó la persona.'], ['¿Alguien lo dice?', 'Media respuesta con un error está bien. Media respuesta que parece completa no: la persona se la va a creer.'], ['¿Cuántas veces preguntó?', 'La librería intenta tres veces. Si algo encima de ella también intenta tres, una pregunta hace nueve llamadas.'], ['¿Qué vio la persona?', 'El final de tu clave, el número de tu cuenta y las tripas de tu código no deben salir en la respuesta.']] },
  foot: 'Libre y de código abierto, con licencia MIT.', code: 'Ver el código en GitHub', made: 'Hecho en México por Jaime Saad.',
};
