from langchain_openai import ChatOpenAI

# It is down. It never answers. It stops in the middle: in Python the same limit counts for each silence.
ai = ChatOpenAI(model="gpt-5-mini", timeout=20, max_retries=1)


async def answer(messages, model=ai):
    """The words, one by one. With FastAPI: StreamingResponse(answer(messages))."""
    why, text = None, ""
    async for piece in model.astream(messages):
        why = piece.response_metadata.get("finish_reason") or why
        text += piece.text
        yield piece.text
    # It ends too soon. It runs out of room. It says no, or nothing.
    if why != "stop" or not text.strip():
        raise RuntimeError(f"The answer is not whole: {why}")
