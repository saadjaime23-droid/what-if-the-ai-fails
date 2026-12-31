import logging

from ollama import AsyncClient

# It never answers, it stops in the middle. The first word of a local model waits until the model is in memory.
ai = AsyncClient(timeout=60)


async def answer(messages, model="llama3.2"):
    """The words, one by one, and an error if they are not all of them."""
    why, text = None, ""
    async for piece in await ai.chat(model=model, messages=messages, stream=True):
        why = piece.done_reason or why
        words = piece.message.content or ""
        text += words
        if words:
            yield words
    # It ends too soon. It runs out of room. It says nothing.
    if why != "stop" or not text.strip():
        raise RuntimeError(f"The answer is not whole: {why}")


async def told(words):
    """What the person reads. With FastAPI: StreamingResponse(told(answer(messages)))."""
    try:
        async for word in words:
            yield word
    except Exception:
        logging.exception("The AI failed")
        yield "\n\nThe answer is not complete. Please try again."
