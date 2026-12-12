"""Generate a lightweight 90-second WAV sample aligned to flagship meeting segments."""

import math
import struct
import wave
from pathlib import Path

from seeds.data.meetings_seed import SEED_MEETINGS

SAMPLE_RATE = 8000
AMPLITUDE = 2800

SPEAKER_FREQS = {
    "Aditya Kundlas": 196.0,   # G3
    "Rahul Verma": 246.94,     # B3
    "Priya Nair": 293.66,      # D4
    "Sneha Kapoor": 329.63,    # E4
}


def generate_flagship_wav(output_path: Path) -> None:
    flagship = SEED_MEETINGS[0]
    duration_ms = flagship["duration_ms"]
    segments = flagship["segments"]

    output_path.parent.mkdir(parents=True, exist_ok=True)
    total_samples = int(SAMPLE_RATE * (duration_ms / 1000.0))

    # Build a fast lookup of (start_sample, end_sample, base_freq)
    ranges = [
        (
            int(SAMPLE_RATE * (seg["start_ms"] / 1000.0)),
            int(SAMPLE_RATE * (seg["end_ms"] / 1000.0)),
            SPEAKER_FREQS.get(seg["speaker"], 220.0),
        )
        for seg in segments
    ]

    frames = bytearray()
    seg_idx = 0
    for i in range(total_samples):
        while seg_idx + 1 < len(ranges) and i >= ranges[seg_idx][1]:
            seg_idx += 1
        start_s, end_s, freq = ranges[seg_idx]
        t = i / SAMPLE_RATE

        # Gentle conversational cadence envelope (syllable-like pulse + soft fade at turn edges)
        local_pos = i - start_s
        turn_len = max(1, end_s - start_s)
        edge_fade = min(1.0, local_pos / 600.0, (turn_len - local_pos) / 600.0)
        cadence = 0.45 + 0.55 * max(0.0, math.sin(2.0 * math.pi * 2.8 * t))
        sample_val = int(
            AMPLITUDE
            * max(0.0, edge_fade)
            * cadence
            * (0.75 * math.sin(2.0 * math.pi * freq * t) + 0.25 * math.sin(2.0 * math.pi * (freq * 1.5) * t))
        )
        frames.extend(struct.pack("<h", max(-32767, min(32767, sample_val))))

    with wave.open(str(output_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(bytes(frames))


if __name__ == "__main__":
    target = (
        Path(__file__).resolve().parents[2]
        / "frontend"
        / "public"
        / "audio"
        / "sprint-planning-sample.wav"
    )
    generate_flagship_wav(target)
    print(f"Generated {target} ({target.stat().st_size} bytes)")
