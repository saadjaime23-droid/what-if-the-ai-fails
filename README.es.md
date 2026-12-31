<div align="center">

# what-if-the-ai-fails

**¿Qué ven las personas cuando falla la IA de tu app?**

Un día se va a caer, va a estar lenta, se va a quedar sin crédito o se va a callar a media palabra. Esto se pone en el lugar de la IA, falla de 16 maneras, una por una, y te dice quién se queda esperando, quién lee media respuesta sin saberlo y cómo arreglarlo.

[**Ver la tarjeta**](https://saadjaime23-droid.github.io/what-if-the-ai-fails/es/) · [English](README.md)

![Una tarjeta de seguridad como las de los aviones, con dieciséis dibujos de un robot y una persona. Para cada librería, las marcas rojas enseñan los días en que las personas no saben qué pasa. Con la cura, todas se ponen verdes](docs/demo.es.gif)

</div>

```sh
npx github:saadjaime23-droid/what-if-the-ai-fails http://localhost:3000/api/chat \
  --body '{"message":"hola"}' --start "npm run dev"
```

Necesitas Node.js 20 o más nuevo. Tu app puede estar en cualquier lenguaje. No hay claves ni nada que pagar, porque nadie habla con la IA real. La herramienta habla en inglés.

![El reporte de un chat escrito como casi todos los primeros ejemplos. En 7 de 16 días malos paga la persona que pregunta: dos días la dejan esperando, varios le dan media respuesta o nada sin ningún error, y cuando se va la IA sigue escribiendo](docs/report.svg)

## Qué hace

Arranca tu app con la dirección de una IA de mentira en el lugar de la real. Pregunta una vez en un día bueno, para saber cómo contesta tu app. Luego la IA de mentira se descompone, y vuelve a preguntar:

| | |
|---|---|
| **Dice que no** | demasiadas preguntas, una vez · está caída · se acabó el dinero · la clave no sirve · el texto es muy largo · un proxy contesta con una página HTML |
| **Se calla** | cuelga · nunca contesta · se calla a la mitad |
| **Miente** | la respuesta acaba antes, como si eso fuera todo · un error a la mitad, después de un 200 · `max_tokens` · el filtro de seguridad · una respuesta vacía |
| **La persona se va** | ¿tu app le dice a la IA que pare, o pagas la respuesta completa? |

La IA de mentira habla como OpenAI (chat completions y responses), Anthropic, Gemini y Ollama, y como todos los que los imitan. Contesta con herramientas y con esquemas JSON cuando tu app los pide, y los embeddings siempre funcionan, así que una app que busca antes de contestar sí llega a la respuesta.

### Una app que ya está prendida

Arráncala tú con la dirección de la IA de mentira, y quita `--start`:

```sh
OPENAI_BASE_URL=http://127.0.0.1:4141/v1 npm run dev
npx github:saadjaime23-droid/what-if-the-ai-fails localhost:3000/api/chat --body '{"message":"hola"}'
```

`ANTHROPIC_BASE_URL`, `GOOGLE_GEMINI_BASE_URL` y `OLLAMA_HOST` van sin el `/v1`. Si tu app está en Docker, agrega `--host 0.0.0.0` y usa `host.docker.internal`. Si la dirección está escrita en tu código, cámbiala ahí.

### Un script o un agente

```sh
npx github:saadjaime23-droid/what-if-the-ai-fails -- python mi_agente.py
```

Corre una vez por cada día. Un código de error es una buena respuesta. Terminar bien con la mitad del texto no lo es.

### Para verlo con tus propios ojos

```sh
npx github:saadjaime23-droid/what-if-the-ai-fails --serve stalls
```

La IA de mentira se queda ahí, teniendo ese día, mientras usas tu app en el navegador.

### En tus pruebas

Termina con 1 cuando alguien se quedaría sin saber, o vería tu clave o tu código, así que puede vivir en tu CI. `--patience 10` son los segundos que te parecen aceptables, y `--only cut,limit,silent` escoge los días.

## Qué hace cada librería por sí sola

Medido con las librerías reales, usadas como en su primer ejemplo, en una computadora con Linux. En negritas, lo que paga la persona. La última columna es con `node:http` y con FastAPI.

<!-- table -->
|  | Está caída | Nunca contesta | Se calla a la mitad | Acaba antes | `max_tokens` | La persona se va |
|---|---|---|---|---|---|---|
| OpenAI, JavaScript 7.83.0 | error, 3 llamadas | **15 min** | **5 min** | **media, sin error** | **media, sin error** | **la IA sigue** |
| OpenAI (responses), JavaScript 7.83.0 | error, 3 llamadas | **15 min** | **5 min** | **media, sin error** | **media, sin error** | **la IA sigue** |
| Anthropic, JavaScript 1.25.0 | error, 3 llamadas | **15 min** | **5 min** | **media, sin error** | **media, sin error** | **la IA sigue** |
| Vercel AI SDK (`textStream`), JavaScript 7.1.23 | **nada, sin error** | **15 min** | **5 min** | **media, sin error** | **media, sin error** | **la IA sigue** |
| LangChain, JavaScript 1.9.1 | **error, 7 llamadas, en 86 s** | **37 min** | **5 min** | **media, sin error** | **media, sin error** | **la IA sigue** |
| Google, JavaScript 3.12.0 | error, 1 llamada | **más de 66 min** | **más de 66 min** | **media, sin error** | **media, sin error** | **la IA sigue** |
| Ollama, JavaScript 0.6.4 | error, 1 llamada | **5 min** | **5 min** | error, 1 llamada | **media, sin error** | **la IA sigue** |
| OpenAI, Python 3.77.0 | error, 3 llamadas | **30 min** | **10 min** | **media, sin error** | **media, sin error** | la IA se calla |
| OpenAI (responses), Python 3.77.0 | error, 3 llamadas | **30 min** | **10 min** | **media, sin error** | **media, sin error** | la IA se calla |
| Anthropic, Python 2.25.0 | error, 3 llamadas | **30 min** | **5 min** | **media, sin error** | **media, sin error** | la IA se calla |
| LangChain, Python 1.8.11 | error, 3 llamadas | **2 min** | **2 min** | **media, sin error** | **media, sin error** | la IA se calla |
| Google, Python 3.12.0 | error, 1 llamada | **más de 66 min** | **más de 66 min** | **media, sin error** | **media, sin error** | la IA se calla |
| Ollama, Python 0.6.5 | error, 1 llamada | **más de 66 min** | **más de 66 min** | **media, sin error** | **media, sin error** | la IA se calla |
| LiteLLM, Python 1.116.0 | error, 3 llamadas | **30 min** | **10 min** | error, 1 llamada | **media, sin error** | la IA se calla |
<!-- /table -->

Algunas cosas que no esperábamos:

- **Ninguna de ellas se queja de media respuesta.** `max_tokens`, el filtro de seguridad y una respuesta vacía llegan como si fueran buenas. La única señal es `finish_reason`, y nadie te la enseña.
- **Tres no tienen ningún límite**: Google en JavaScript y en Python, y Ollama en Python. Después de una hora y seis minutos seguían esperando, y dejamos de mirar. LangChain en Python espera dos minutos con `astream`, y con `stream` también pasó de la hora.
- **En JavaScript, el `timeout` se acaba con el primer byte.** Si la IA se calla a la mitad, quien cuelga es Node.js, cinco minutos después. En Python, el mismo número cuenta para cada silencio.
- **Con el Vercel AI SDK, `textStream` deja fuera los errores.** Cuando la IA está caída, el ciclo termina normal y sin palabras. Los errores están en `stream` y en `onError`. Y `timeout.firstChunkMs` empieza a contar cuando el proveedor ya contestó, así que no ayuda cuando nunca contesta (7.1).
- **LangChain para JavaScript pregunta 7 veces**, y cada vez espera más.

La tabla completa, con todos los días, está en [`measure/results.json`](measure/results.json). Una prueba la repite cada lunes con las versiones más nuevas.

## La cura

[`cures/`](cures) tiene un archivo para cada librería: [OpenAI](cures/openai.js), [Anthropic](cures/anthropic.js), [Vercel AI SDK](cures/vercel.js), [LangChain](cures/langchain.js), [Google](cures/google.js) y [Ollama](cures/ollama.js) para JavaScript, y [OpenAI](cures/openai.py), [Anthropic](cures/anthropic.py), [LangChain](cures/langchain.py), [Google](cures/google.py), [Ollama](cures/ollama.py) y [LiteLLM](cures/litellm.py) para Python. Cada uno decide cuánto es demasiado, se fija en cómo termina la respuesta y calla a la IA cuando la persona se va. Pasan todos los días con la librería real.

El reporte te dice cuál es la tuya, y `--cure` la imprime.

`answer` lanza un error cuando la respuesta no está completa. Lo que lee la persona lo decides tú. En Python, cada archivo trae `told`, que ya lo hace. En JavaScript:

```js
const gone = new AbortController();
res.on('close', () => gone.abort());
try {
  await answer(messages, (text) => res.write(text), gone.signal);
} catch (error) {
  console.error(error);
  res.write('\n\nLa respuesta no está completa. Intenta otra vez.');
}
res.end();
```

## Qué no hace

- No dice si las respuestas de tu IA son buenas.
- Mira lo que manda tu app, no lo que enseña tu página. Si la app dice que algo salió mal, revisa con `--serve` que la página también lo diga.
- Si las palabras de la IA no regresan a quien pregunta (un trabajo que corre solo, por ejemplo), solo puede juzgar los errores, el tiempo y las llamadas. Te avisa cuando pasa eso.
- Es para una app en tu computadora o en un ambiente de pruebas. No para la que están usando las personas.

## Contribuir

[`CONTRIBUTING.md`](CONTRIBUTING.md) dice dónde está cada cosa. Lo más útil: otra librería, medida, con su cura.

MIT. La letra es [B612](https://github.com/polarsys/b612), hecha para las pantallas de los aviones, con licencia SIL Open Font.
