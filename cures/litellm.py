import logging

from litellm import acompletion


async def answer(messages, model="openai/gpt-6.1-terra"):
    """The words, one by one, and an error if they are not all of them."""
    why, text = None, ""
    # It is down. It never answers. It stops in the middle: the same limit counts for each silence.
    async for piece in await acompletion(model=model, messages=messages, stream=True, timeout=12, max_retries=1):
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
