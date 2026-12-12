"""Shared millisecond timestamp formatting helpers."""


def format_ms_timestamp(ms: int) -> str:
    """Format millisecond offsets consistently as MM:SS or HH:MM:SS."""
    total_sec = max(0, ms // 1000)
    hours = total_sec // 3600
    minutes = (total_sec % 3600) // 60
    seconds = total_sec % 60
    if hours > 0:
        return f"{hours:02d}:{minutes:02d}:{seconds:02d}"
    return f"{minutes:02d}:{seconds:02d}"
