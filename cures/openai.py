import logging

from openai import AsyncOpenAI

# It is down. It never answers. It stops in the middle: in Python the same limit counts for each silence.
ai = AsyncOpenAI(timeout=12, max_retries=1)


async def answer(messages, model="gpt-6.1-terra"):
    """The words, one by one, and an error if they are not all of them."""
    why, text = None, ""
    # "async with" hangs up when the person leaves.
    async with await ai.chat.completions.create(model=model, messages=messages, stream=True) as stream:
        async for piece in stream:
            if not piece.choices:
                continue
            words = piece.choices[0].delta.content or ""
            why = piece.choices[0].finish_reason or why
            text += words
            if words:
                yield words
    # It ends too soon. It runs out of room. It says no, or nothing.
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
