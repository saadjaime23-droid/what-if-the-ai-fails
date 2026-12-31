from openai import AsyncOpenAI

# It is down. It never answers. It stops in the middle: in Python the same limit counts for each silence.
ai = AsyncOpenAI(timeout=20, max_retries=1)


async def answer(input, model="gpt-5-mini"):
    """The words, one by one. With FastAPI: StreamingResponse(answer(messages))."""
    last, text = None, ""
    # "async with" hangs up when the person leaves.
    async with await ai.responses.create(model=model, input=input, stream=True) as stream:
        async for event in stream:
            last = event.type
            if last == "response.output_text.delta":
                text += event.delta
                yield event.delta
    # The last event of a whole answer is response.completed. The others are response.incomplete and response.failed.
    if last != "response.completed" or not text.strip():
        raise RuntimeError(f"The answer is not whole: {last}")
