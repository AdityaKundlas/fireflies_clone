# REST API Specification (`/api/v1`)

All endpoints return JSON (`application/json`) unless noted (e.g., file export downloads or `204 No Content`).

## 1. Conventions & Error Envelope

- **Prefix:** `/api/v1` (except `/health`)
- **HTTP Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request` (domain/validation rule violation), `404 Not Found`, `409 Conflict` (duplicate constraint, e.g., duplicate bookmark), `422 Unprocessable Entity` (Pydantic schema validation).
- **Error Format:**
  ```json
  {
    "detail": "Segment end_ms (95000) cannot exceed meeting duration_ms (90000).",
    "code": "INVALID_SEGMENT_RANGE"
  }
  ```
- **Pagination Bounds:** `page >= 1`, `1 <= limit <= 100` (default `limit = 20`).

---

## 2. Health Endpoint

### `GET /health`
Returns service and database readiness.
```json
{
  "status": "ok",
  "database": "connected",
  "fts5_available": true
}
```

---

## 3. Meeting Endpoints

### `GET /api/v1/meetings`
Query parameters:
- `q` (string, optional): Case-insensitive title search.
- `participant` (string, optional): Filter by participant name substring.
- `date_from` (ISO date/datetime, optional): Inclusive start UTC date.
- `date_to` (ISO date/datetime, optional): Inclusive end UTC date.
- `source_type` (`seeded | imported | manual`, optional).
- `sort` (`newest | oldest | duration_desc | title_asc`, default `newest`; `newest` sorts by `meeting_date DESC, id DESC`).
- `page` (int, default `1`).
- `limit` (int, default `20`, max `100`).

Response `200 OK`:
```json
{
  "items": [
    {
      "id": 1,
      "title": "Engineering Sprint Planning — Q4 Release",
      "meeting_date": "2026-12-10T10:00:00Z",
      "duration_ms": 180000,
      "media_url": "/audio/sprint-planning-sample.wav",
      "source_type": "seeded",
      "language": "English (Global)",
      "participants": [
        { "id": 1, "meeting_id": 1, "name": "Aditya Kundlas", "email": "aditya@acme.dev", "avatar_color": "#6B4EFF", "role": "Engineering Lead" }
      ],
      "action_items_count": 4,
      "pending_action_items_count": 2,
      "summary_preview": "Aligned on API contracts, SQLite FTS5 indexing, and Q4 rollout schedule.",
      "created_at": "2026-12-10T10:05:00Z",
      "updated_at": "2026-12-10T10:05:00Z"
    }
  ],
  "total": 8,
  "page": 1,
  "limit": 20,
  "total_pages": 1
}
```

### `POST /api/v1/meetings`
Creates a manual meeting (optionally with initial participants). Returns `201 Created`.
Request:
```json
{
  "title": "Architecture Sync",
  "meeting_date": "2026-12-12T09:00:00Z",
  "duration_ms": 600000,
  "language": "English (Global)",
  "participants": [{ "name": "Aditya Kundlas", "role": "Lead" }]
}
```

### `GET /api/v1/meetings/{meeting_id}`
Returns full hydrated meeting detail (`participants`, `summary`, `chapters`, `action_items`, `bookmarks`, and `segments_count`; transcript segments can also be fetched via `/transcript` or included cleanly — we will include `participants`, `summary`, `chapters`, `action_items`, `bookmarks` in detail and keep `/transcript` dedicated or hydrated cleanly). Returns `404` if missing.

### `PATCH /api/v1/meetings/{meeting_id}`
Updates `title`, `meeting_date`, `duration_ms`, `language`, and/or `participants` (preserving existing participant IDs referenced by segments). Returns `200 OK`.

### `DELETE /api/v1/meetings/{meeting_id}`
Deletes meeting and cascades to all owned records + FTS5 entries. Returns `204 No Content`.

### `POST /api/v1/meetings/import`
Atomic import from pasted text or file upload (`multipart/form-data` or JSON payload). Max size `2 MB`.
- Supports:
  1. JSON normalized schema (`{ title, meeting_date?, participants?, segments: [{ speaker, start_ms, end_ms, text }] }`).
  2. Plain text (`[MM:SS] Speaker: Text` or `[HH:MM:SS] Speaker: Text`; if timestamps are omitted, clearly marks `estimated_timestamps: true` and uses deterministic speaking-rate pacing).
- Returns `201 Created` with the created `MeetingDetailResponse`.
- Returns `400` / `422` with clear validation message on malformed input, empty dialogue, or invalid timestamps; rolls back completely.

---

## 4. Transcript Endpoints

### `GET /api/v1/meetings/{meeting_id}/transcript`
Returns ordered `transcript_segments` (`ORDER BY sequence_number ASC`) with embedded `participant` info (`name`, `avatar_color`, `role`).

### `POST /api/v1/meetings/{meeting_id}/transcript`
Appends or inserts a segment (`participant_id`, `start_ms`, `end_ms`, `text`). Validates same-meeting participant and bounds. Returns `201 Created`.

### `PATCH /api/v1/meetings/{meeting_id}/transcript/{segment_id}`
Updates segment `text`, `participant_id`, `start_ms`, or `end_ms` and updates FTS5 index. Returns `200 OK`.

### `DELETE /api/v1/meetings/{meeting_id}/transcript/{segment_id}`
Deletes segment and syncs FTS5 index. Returns `204 No Content`.

---

## 5. Summary Endpoints

### `GET /api/v1/meetings/{meeting_id}/summary`
Returns the meeting's summary (`overview`, `key_points`, `decisions`, `generation_method`, `updated_at`).

### `PATCH /api/v1/meetings/{meeting_id}/summary`
Updates `overview`, `key_points`, `decisions` (sets `generation_method = "manual"` when edited by user). Validates `source_segment_id` references belong to `meeting_id`.

### `POST /api/v1/meetings/{meeting_id}/summary/generate`
Runs deterministic extractive summary extraction from transcript segments. Accepts `{ "force": false }`. If existing summary has `generation_method == "manual"` and `force` is `false`, returns `409 Conflict` so the UI prompts for confirmation before overwriting user notes.

---

## 6. Chapter Endpoints

### `GET /api/v1/meetings/{meeting_id}/chapters`
### `POST /api/v1/meetings/{meeting_id}/chapters` (`201 Created`)
### `PATCH /api/v1/meetings/{meeting_id}/chapters/{chapter_id}` (`200 OK`)
### `DELETE /api/v1/meetings/{meeting_id}/chapters/{chapter_id}` (`204 No Content`)

---

## 7. Action Item Endpoints

### `GET /api/v1/meetings/{meeting_id}/action-items`
### `POST /api/v1/meetings/{meeting_id}/action-items` (`201 Created`)
Request:
```json
{
  "description": "Finalize Alembic migration for FTS5 index",
  "assignee_id": 2,
  "source_segment_id": 14,
  "due_date": "2026-12-18"
}
```
### `PATCH /api/v1/action-items/{action_item_id}` (`200 OK`)
Supports updating `description`, `assignee_id`, `due_date`, `source_segment_id`, and `status` (`pending` / `completed`). Setting `status = "completed"` sets `completed_at = utcnow()`; setting `status = "pending"` clears `completed_at = null`.
### `DELETE /api/v1/action-items/{action_item_id}` (`204 No Content`)

---

## 8. Bonus Endpoints (Search, Bookmarks, Export)

### `GET /api/v1/search?q=...&limit=30`
Global transcript + meeting title search via SQLite FTS5 (`BM25` ranking) with parameterized `LIKE` fallback.
Response `200 OK`:
```json
{
  "query": "pagination",
  "engine": "fts5",
  "results": [
    {
      "meeting_id": 1,
      "meeting_title": "Engineering Sprint Planning — Q4 Release",
      "meeting_date": "2026-12-10T10:00:00Z",
      "segment_id": 8,
      "speaker_name": "Rahul Verma",
      "start_ms": 62000,
      "text": "Let's enforce server-side pagination with deterministic sorting.",
      "rank": -2.41
    }
  ]
}
```

### `GET /api/v1/meetings/{meeting_id}/bookmarks`
### `POST /api/v1/meetings/{meeting_id}/bookmarks` (`201 Created`; `409 Conflict` if segment already bookmarked)
### `DELETE /api/v1/bookmarks/{bookmark_id}` (`204 No Content`)

### `GET /api/v1/meetings/{meeting_id}/export?format=md|txt`
Returns downloadable file (`Content-Disposition: attachment; filename="engineering-sprint-planning.md"`).

---

## 9. AskFred Grounded Meeting Q&A Endpoint

### `POST /api/v1/meetings/{meeting_id}/ask`

Answers natural-language questions grounded exclusively in the selected meeting's transcript, summary, decisions, chapters, and action items. Uses the backend-configured Gemini OpenAI-compatible API (`gemini-3.5-flash-lite`) when `LLM_API_KEY` is present, and automatically degrades to a clearly labeled deterministic fallback when credentials are missing, quota is exhausted, or citation validation fails.

### `POST /api/v1/ask`

Workspace-scoped AskFred endpoint used by the Home assistant and Meetings Library AskFred pane. Retrieves summaries, action items, and FTS5-matched transcript segments across recent meetings (`ASKFRED_MAX_CONTEXT_CHARS` bounded), uses the shared Gemini LLM client and rate/concurrency limiters, resolves clickable cross-meeting citations (`meeting_id`, `meeting_title`, `start_ms`, `quote`), and degrades cleanly to a deterministic workspace search fallback on provider error or missing credentials.

Request (`2..1000` char trimmed `question`; optional `history` up to `6` `user`/`assistant` turns, `extra="forbid"`):
```json
{
  "question": "How are outbound webhook retries and HMAC signatures handled?",
  "history": [
    { "role": "user", "content": "What release is this?" },
    { "role": "assistant", "content": "The meeting covers the Q4 Checkout v2 release." }
  ]
}
```

Response (`200 OK`):
```json
{
  "meeting_id": 1,
  "question": "How are outbound webhook retries and HMAC signatures handled?",
  "answer": "Outbound webhooks verify the HMAC signature before parsing the payload and cap exponential retries at 24 hours; after five failures, events route to the dead-letter queue.",
  "answer_mode": "llm",
  "provider_label": "Gemini AI",
  "grounded": true,
  "fallback_reason": null,
  "citations": [
    {
      "segment_id": 4,
      "sequence_number": 4,
      "speaker_name": "Aditya Kundlas",
      "start_ms": 23500,
      "quote": "Good. For outbound webhooks, let's verify the HMAC signature before parsing the payload and cap exponential retries at 24 hours."
    }
  ]
}
```

Validation & Safeguard Status Codes:
- `200 OK`: Grounded AI answer (`answer_mode: "llm"`), deterministic fallback (`answer_mode: "transcript_fallback"`), or honest unanswerable response (`grounded: false`, `citations: []`).
- `404 Not Found`: Unknown `meeting_id`.
- `413 Payload Too Large`: Raw request exceeds `ASKFRED_MAX_REQUEST_BYTES` (`16384`).
- `422 Unprocessable Entity`: Blank/oversized question, `>6` history turns, `system` role in history, or unknown fields (`extra="forbid"`).
- `429 Too Many Requests`: In-memory per-client (`10/min`), global (`12/min`), or concurrent provider slot (`4`) limit exceeded.
