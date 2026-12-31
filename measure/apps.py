"""The same question with each library, as its first example does it: no options, no care.
`python apps.py openai` or, as a server, `APP=openai uvicorn apps:server`."""
import asyncio
import os
import sys

ASK = "Tell me a story"
MESSAGES = [{"role": "user", "content": ASK}]


async def openai():
    from openai import AsyncOpenAI

    async for piece in await AsyncOpenAI().chat.completions.create(model="gpt-6.1-terra", stream=True, messages=MESSAGES):
        yield piece.choices[0].delta.content or "" if piece.choices else ""


async def openai_responses():
    from openai import AsyncOpenAI

    async for event in await AsyncOpenAI().responses.create(model="gpt-6.1-terra", stream=True, input=ASK):
        if event.type == "response.output_text.delta":
            yield event.delta


async def anthropic():
    from anthropic import AsyncAnthropic

    async with AsyncAnthropic().messages.stream(model="claude-haiku-5-5", max_tokens=1000, messages=MESSAGES) as stream:
        async for text in stream.text_stream:
            yield text


async def langchain():
    from langchain_openai import ChatOpenAI

    async for piece in ChatOpenAI(model="gpt-6.1-terra").astream(ASK):
        yield piece.text


async def google():
    from google import genai

    client = genai.Client()
    async for piece in await client.aio.models.generate_content_stream(model="gemini-3.8-flash", contents=ASK):
        yield piece.text or ""


async def ollama():
    from ollama import AsyncClient

    async for piece in await AsyncClient().chat(model="llama3.2", stream=True, messages=MESSAGES):
        yield piece.message.content or ""


async def litellm():
    import litellm

    async for piece in await litellm.acompletion(model="openai/gpt-6.1-terra", stream=True, messages=MESSAGES):
        yield piece.choices[0].delta.content or ""


async def main(name):
    async for text in globals()[name]():
        sys.stdout.write(text)
        sys.stdout.flush()


if os.environ.get("APP"):
    from fastapi import FastAPI
    from fastapi.responses import StreamingResponse

    server = FastAPI()

    @server.post("/")
    async def chat():
        return StreamingResponse(globals()[os.environ["APP"]](), media_type="text/plain")
elif __name__ == "__main__":
    asyncio.run(main(sys.argv[1]))
