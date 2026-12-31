from ollama import AsyncClient

# It never answers, it stops in the middle. The first word of a local model waits until the model is in memory.
ai = AsyncClient(timeout=60)


async def answer(messages, model="llama3.2"):
    """The words, one by one. With FastAPI: StreamingResponse(answer(messages))."""
    why, text = None, ""
    async for piece in await ai.chat(model=model, messages=messages, stream=True):
        why = piece.done_reason or why
        text += piece.message.content or ""
        yield piece.message.content or ""
    # It ends too soon. It runs out of room. It says nothing.
    if why != "stop" or not text.strip():
        raise RuntimeError(f"The answer is not whole: {why}")
