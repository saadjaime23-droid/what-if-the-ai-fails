from google import genai
from google.genai import types

# Too many requests: by itself it does not try again. It never answers, it stops in the middle: here the limit is in milliseconds.
ai = genai.Client(http_options=types.HttpOptions(timeout=20_000, retry_options=types.HttpRetryOptions(attempts=2)))


async def answer(contents, model="gemini-3-flash"):
    """The words, one by one. With FastAPI: StreamingResponse(answer(contents))."""
    why, text = None, ""
    async for piece in await ai.aio.models.generate_content_stream(model=model, contents=contents):
        why = (piece.candidates[0].finish_reason if piece.candidates else None) or why
        if piece.text:
            text += piece.text
            yield piece.text
    # It ends too soon. It runs out of room. It says no, or nothing.
    if why != types.FinishReason.STOP or not text.strip():
        raise RuntimeError(f"The answer is not whole: {why}")
