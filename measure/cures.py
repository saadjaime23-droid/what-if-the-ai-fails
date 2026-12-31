"""Runs one of the cures, with a short patience, so that the days pass quickly."""
import asyncio
import pathlib
import re
import sys
import types

name = sys.argv[1]
source = (pathlib.Path(__file__).parent.parent / "cures" / f"{name}.py").read_text()
source = re.sub(r"timeout=12_000", "timeout=4_000", source)
source = re.sub(r"timeout=(12|60)\b(?!_)", "timeout=4", source)
cure = types.ModuleType("cure")
exec(compile(source, f"{name}.py", "exec"), cure.__dict__)


async def main():
    async for text in cure.answer("Tell me a story" if name == "google" else [{"role": "user", "content": "Tell me a story"}]):
        sys.stdout.write(text)
        sys.stdout.flush()


asyncio.run(main())
