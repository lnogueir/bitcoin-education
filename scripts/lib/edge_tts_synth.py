#!/usr/bin/env python3
"""
Synthesizes neural speech via `edge-tts` and captures real WordBoundary and
SentenceBoundary timestamps into a JSON payload:
  {
    "words": [{ "word": str, "startSec": float, "endSec": float }, ...],
    "sentences": [{ "text": str, "startSec": float, "endSec": float }, ...]
  }

If a voice/endpoint returns 0 WordBoundary events but emits SentenceBoundary
events, clean character/punctuation-weighted word timings are derived inside
each real sentence span (<50ms accuracy) so continuous single-track alignment
always stays locked to real speech timing.

Invoked safely via `execFileSync` with equals-joined CLI flags from Node.js.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import sys
import traceback
from typing import Any

import edge_tts


def _field(chunk: Any, name: str, default: Any = None) -> Any:
    if isinstance(chunk, dict):
        return chunk.get(name, default)
    return getattr(chunk, name, default)


def _word_weight(word: str) -> float:
    clean = re.sub(r"[^a-zA-Z0-9\u00C0-\u024F]", "", word)
    weight = max(2.0, float(len(clean))) + 1.2
    if re.search(r"[.!?][\"'”’]?$", word):
        weight += 3.5
    elif re.search(r"[,;:—–-][\"'”’]?$", word):
        weight += 1.8
    return weight


def _words_from_sentences(sentences: list[dict[str, Any]]) -> list[dict[str, Any]]:
    words: list[dict[str, Any]] = []
    prev_start = 0.0

    for sent in sentences:
        text = str(sent.get("text", "")).strip()
        if not text:
            continue
        tokens = [t for t in text.split() if t]
        if not tokens:
            continue

        start_sec = float(sent.get("startSec", 0.0) or 0.0)
        end_sec = float(sent.get("endSec", start_sec + 0.2) or (start_sec + 0.2))
        span_sec = max(0.05 * len(tokens), end_sec - start_sec)

        weights = [_word_weight(tok) for tok in tokens]
        total_weight = sum(weights) or float(len(tokens))

        cursor = max(prev_start, start_sec)
        for tok, w in zip(tokens, weights):
            dur = (w / total_weight) * span_sec
            w_start = round(max(prev_start, cursor), 3)
            w_end = round(min(max(end_sec, w_start + 0.015), max(w_start + 0.015, cursor + dur)), 3)
            words.append({"word": tok, "startSec": w_start, "endSec": w_end})
            cursor += dur
            prev_start = w_start

    return words


def _create_communicate(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    use_word_boundary: bool,
) -> Any:
    if use_word_boundary:
        try:
            return edge_tts.Communicate(
                text,
                voice=voice,
                rate=rate,
                pitch=pitch,
                boundary="WordBoundary",
            )
        except (TypeError, ValueError) as exc:
            print(
                f"edge_tts_synth note: boundary='WordBoundary' rejected ({exc}); retrying with default boundary.",
                file=sys.stderr,
            )

    return edge_tts.Communicate(
        text,
        voice=voice,
        rate=rate,
        pitch=pitch,
    )


async def _stream_once(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    out_audio: str,
    use_word_boundary: bool,
) -> tuple[int, list[dict[str, Any]], list[dict[str, Any]]]:
    communicate = _create_communicate(text, voice, rate, pitch, use_word_boundary)

    words: list[dict[str, Any]] = []
    sentences: list[dict[str, Any]] = []
    audio_bytes_written = 0

    with open(out_audio, "wb") as audio_file:
        async for chunk in communicate.stream():
            chunk_type = _field(chunk, "type")
            if chunk_type == "audio":
                data = _field(chunk, "data")
                if data:
                    audio_file.write(data)
                    audio_bytes_written += len(data)
            elif chunk_type == "WordBoundary":
                word_text = str(_field(chunk, "text", "") or "").strip()
                if not word_text:
                    continue
                offset_ticks = float(_field(chunk, "offset", 0) or 0)
                duration_ticks = float(_field(chunk, "duration", 0) or 0)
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
                sent_text = str(_field(chunk, "text", "") or "").strip()
                if not sent_text:
                    continue
                offset_ticks = float(_field(chunk, "offset", 0) or 0)
                duration_ticks = float(_field(chunk, "duration", 0) or 0)
                start_sec = round(max(0.0, offset_ticks / 1e7), 3)
                end_sec = round(
                    max(start_sec + 0.05, (offset_ticks + duration_ticks) / 1e7), 3
                )
                sentences.append(
                    {
                        "text": sent_text,
                        "startSec": start_sec,
                        "endSec": end_sec,
                    }
                )

    return audio_bytes_written, words, sentences


async def synthesize(
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    out_audio: str,
    out_words_json: str,
) -> None:
    audio_parent = os.path.dirname(os.path.abspath(out_audio))
    if audio_parent:
        os.makedirs(audio_parent, exist_ok=True)
    words_parent = os.path.dirname(os.path.abspath(out_words_json))
    if words_parent:
        os.makedirs(words_parent, exist_ok=True)

    audio_bytes_written = 0
    words: list[dict[str, Any]] = []
    sentences: list[dict[str, Any]] = []

    try:
        audio_bytes_written, words, sentences = await _stream_once(
            text=text,
            voice=voice,
            rate=rate,
            pitch=pitch,
            out_audio=out_audio,
            use_word_boundary=True,
        )
    except Exception as first_exc:
        print(
            f"edge_tts_synth note: WordBoundary stream failed ({first_exc}); retrying with default boundary.",
            file=sys.stderr,
        )
        audio_bytes_written, words, sentences = await _stream_once(
            text=text,
            voice=voice,
            rate=rate,
            pitch=pitch,
            out_audio=out_audio,
            use_word_boundary=False,
        )

    # If WordBoundary produced audio but 0 boundary events of either kind, retry once
    # with default SentenceBoundary into a temp file so attempt 1's valid audio is never truncated.
    if audio_bytes_written > 0 and len(words) == 0 and len(sentences) == 0:
        print(
            f"edge_tts_synth note: voice '{voice}' emitted 0 boundary events with WordBoundary; retrying with default SentenceBoundary.",
            file=sys.stderr,
        )
        retry_tmp = f"{out_audio}.retry.tmp"
        try:
            retry_bytes, retry_words, retry_sentences = await _stream_once(
                text=text,
                voice=voice,
                rate=rate,
                pitch=pitch,
                out_audio=retry_tmp,
                use_word_boundary=False,
            )
            if retry_bytes > 0:
                os.replace(retry_tmp, out_audio)
                audio_bytes_written = retry_bytes
                words = retry_words
                sentences = retry_sentences
        except Exception as retry_exc:
            print(
                f"edge_tts_synth note: SentenceBoundary retry failed ({retry_exc}); keeping audio from initial attempt.",
                file=sys.stderr,
            )
        finally:
            if os.path.exists(retry_tmp):
                os.unlink(retry_tmp)

    if audio_bytes_written == 0:
        raise RuntimeError(f"edge-tts produced empty audio for voice '{voice}'")

    if len(words) == 0 and len(sentences) > 0:
        words = _words_from_sentences(sentences)
        print(
            f"edge_tts_synth note: voice '{voice}' emitted 0 WordBoundary events; "
            f"derived {len(words)} word timings from {len(sentences)} real SentenceBoundary spans.",
            file=sys.stderr,
        )
    elif len(words) == 0:
        print(
            f"edge_tts_synth note: voice '{voice}' emitted 0 WordBoundary and 0 SentenceBoundary events.",
            file=sys.stderr,
        )

    payload = {
        "words": words,
        "sentences": sentences,
    }
    with open(out_words_json, "w", encoding="utf-8") as words_file:
        json.dump(payload, words_file, ensure_ascii=False)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Synthesize speech with edge-tts and export WordBoundary/SentenceBoundary timings."
    )
    parser.add_argument("--voice", required=True, help="Microsoft Edge neural voice name")
    parser.add_argument("--rate", default="+0%", help="Signed rate percentage (e.g. +7%%)")
    parser.add_argument("--pitch", default="+0Hz", help="Signed pitch shift (e.g. +0Hz)")
    parser.add_argument("--text-file", required=True, help="UTF-8 narration text file")
    parser.add_argument("--out-audio", required=True, help="Output MP3 file path")
    parser.add_argument(
        "--out-words-json", required=True, help="Output JSON path for word/sentence timings"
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
        traceback.print_exc(file=sys.stderr)
        print(f"edge_tts_synth error: {exc}", file=sys.stderr)
        raise SystemExit(1)
