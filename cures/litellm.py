from litellm import acompletion


async def answer(messages, model="openai/gpt-5-mini"):
    """The words, one by one. With FastAPI: StreamingResponse(answer(messages))."""
    why, text = None, ""
    # It is down. It never answers. It stops in the middle: the same limit counts for each silence.
    async for piece in await acompletion(model=model, messages=messages, stream=True, timeout=20, max_retries=1):
        words = piece.choices[0].delta.content or ""
        why = piece.choices[0].finish_reason or why
        text += words
        yield words
    # It ends too soon. It runs out of room. It says no, or nothing.
    if why != "stop" or not text.strip():
        raise RuntimeError(f"The answer is not whole: {why}")
