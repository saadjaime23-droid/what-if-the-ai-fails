import logging

from openai import AsyncOpenAI

# It is down. It never answers. It stops in the middle: in Python the same limit counts for each silence.
ai = AsyncOpenAI(timeout=12, max_retries=1)


async def answer(messages, model="gpt-6.1-terra"):
    """The words, one by one, and an error if they are not all of them."""
    last, text = None, ""
    # "async with" hangs up when the person leaves.
    async with await ai.responses.create(model=model, input=messages, stream=True) as stream:
        async for event in stream:
            last = event.type
            if last == "response.output_text.delta":
                text += event.delta
                yield event.delta
    # The last event of a whole answer is response.completed. The others are response.incomplete and response.failed.
    if last != "response.completed" or not text.strip():
        raise RuntimeError(f"The answer is not whole: {last}")


async def told(words):
    """What the person reads. With FastAPI: StreamingResponse(told(answer(messages)))."""
    try:
        async for word in words:
            yield word
    except Exception:
        logging.exception("The AI failed")
        yield "\n\nThe answer is not complete. Please try again."
