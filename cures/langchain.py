import logging

from langchain_openai import ChatOpenAI

# It is down. It never answers. It stops in the middle: in Python the same limit counts for each silence.
ai = ChatOpenAI(model="gpt-6.1-terra", timeout=12, max_retries=1)


async def answer(messages, model=ai):
    """The words, one by one, and an error if they are not all of them."""
    why, text = None, ""
    async for piece in model.astream(messages):
        why = piece.response_metadata.get("finish_reason") or why
        text += piece.text
        if piece.text:
            yield piece.text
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
