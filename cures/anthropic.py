import logging

from anthropic import AsyncAnthropic

# It is down. It never answers. It stops in the middle: in Python the same limit counts for each silence.
ai = AsyncAnthropic(timeout=12, max_retries=1)


async def answer(messages, model="claude-haiku-5-5"):
    """The words, one by one, and an error if they are not all of them."""
    why, text = None, ""
    # "async with" hangs up when the person leaves.
    async with ai.messages.stream(model=model, messages=messages, max_tokens=4096) as stream:
        async for event in stream:
            if event.type == "text":
                text += event.text
                yield event.text
            elif event.type == "message_delta":
                why = event.delta.stop_reason
    # It ends too soon. It runs out of room. It says no, or nothing.
    if why != "end_turn" or not text.strip():
        raise RuntimeError(f"The answer is not whole: {why}")


async def told(words):
    """What the person reads. With FastAPI: StreamingResponse(told(answer(messages)))."""
    try:
        async for word in words:
            yield word
    except Exception:
        logging.exception("The AI failed")
        yield "\n\nThe answer is not complete. Please try again."
