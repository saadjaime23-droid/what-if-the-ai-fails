from openai import AsyncOpenAI

# It is down. It never answers. It stops in the middle: in Python the same limit counts for each silence.
ai = AsyncOpenAI(timeout=20, max_retries=1)


async def answer(messages, model="gpt-5-mini"):
    """The words, one by one. With FastAPI: StreamingResponse(answer(messages))."""
    why, text = None, ""
    # "async with" hangs up when the person leaves.
    async with await ai.chat.completions.create(model=model, messages=messages, stream=True) as stream:
        async for piece in stream:
            if not piece.choices:
                continue
            words = piece.choices[0].delta.content or ""
            why = piece.choices[0].finish_reason or why
            text += words
            yield words
    # It ends too soon. It runs out of room. It says no, or nothing.
    if why != "stop" or not text.strip():
        raise RuntimeError(f"The answer is not whole: {why}")
