#!/usr/bin/env python3
"""
Synthesizes neural speech via `edge-tts` and captures real WordBoundary
timestamps into a JSON array of `{ "word": str, "startSec": float, "endSec": float }`.

Invoked safely via `execFileSync` with equals-joined CLI flags from Node.js.
"""

from __future__ import annotations

import argparse
import asyncio
import inspect
import json
import os
import sys
from typing import Any

import edge_tts


async def synthesize(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    out_audio: str,
    out_words_json: str,
) -> None:
    kwargs: dict[str, Any] = {
        "voice": voice,
        "rate": rate,
        "pitch": pitch,
    }
    init_params = inspect.signature(edge_tts.Communicate.__init__).parameters
    if "boundary" in init_params:
        kwargs["boundary"] = "WordBoundary"

    communicate = edge_tts.Communicate(text, **kwargs)

    audio_parent = os.path.dirname(os.path.abspath(out_audio))
    if audio_parent:
        os.makedirs(audio_parent, exist_ok=True)
    words_parent = os.path.dirname(os.path.abspath(out_words_json))
    if words_parent:
        os.makedirs(words_parent, exist_ok=True)

    words: list[dict[str, Any]] = []
    sentence_boundaries = 0
    audio_bytes_written = 0

    with open(out_audio, "wb") as audio_file:
        async for chunk in communicate.stream():
            chunk_type = chunk.get("type")
            if chunk_type == "audio":
                data = chunk.get("data")
                if data:
                    audio_file.write(data)
                    audio_bytes_written += len(data)
            elif chunk_type == "WordBoundary":
                word_text = str(chunk.get("text", "")).strip()
                if not word_text:
                    continue
                offset_ticks = float(chunk.get("offset", 0) or 0)
                duration_ticks = float(chunk.get("duration", 0) or 0)
                start_sec = round(max(0.0, offset_ticks / 1e7), 3)
                end_sec = round(
                    max(start_sec + 0.01, (offset_ticks + duration_ticks) / 1e7), 3
                )
                words.append(
                    {
                        "word": word_text,
                        "startSec": start_sec,
                        "endSec": end_sec,
                    }
                )
            elif chunk_type == "SentenceBoundary":
                sentence_boundaries += 1

    if audio_bytes_written == 0:
        raise RuntimeError(f"edge-tts produced empty audio for voice '{voice}'")

    if len(words) == 0:
        print(
            f"edge_tts_synth note: voice '{voice}' emitted 0 WordBoundary events "
            f"({sentence_boundaries} SentenceBoundary); falling back cleanly.",
            file=sys.stderr,
        )

    with open(out_words_json, "w", encoding="utf-8") as words_file:
        json.dump(words, words_file, ensure_ascii=False)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Synthesize speech with edge-tts and export WordBoundary timings."
    )
    parser.add_argument("--voice", required=True, help="Microsoft Edge neural voice name")
    parser.add_argument("--rate", default="+0%", help="Signed rate percentage (e.g. +10%)")
    parser.add_argument("--pitch", default="+0Hz", help="Signed pitch shift (e.g. +1Hz)")
    parser.add_argument("--text-file", required=True, help="UTF-8 narration text file")
    parser.add_argument("--out-audio", required=True, help="Output MP3 file path")
    parser.add_argument(
        "--out-words-json", required=True, help="Output JSON path for word timings"
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    with open(args.text_file, "r", encoding="utf-8") as f:
        text = f.read().strip()

    if not text:
        print("Error: narration text file is empty.", file=sys.stderr)
        return 1

    asyncio.run(
        synthesize(
            text=text,
            voice=args.voice,
            rate=args.rate,
            pitch=args.pitch,
            out_audio=args.out_audio,
            out_words_json=args.out_words_json,
        )
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"edge_tts_synth error: {exc}", file=sys.stderr)
        raise SystemExit(1)
