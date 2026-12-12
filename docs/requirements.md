# Requirements Traceability Matrix

This document maps every requirement in the assignment specification to concrete backend/frontend modules and verifiable acceptance criteria.

## 1. Mandatory Requirements

| ID | Requirement | Backend Module(s) | Frontend Module(s) | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **REQ-01** | Direct workspace entry (no auth) | `app/core/config.py` | `app/layout.tsx`, `components/layout/SidebarRail.tsx` | Opening `/` or `/meetings` loads directly into the workspace with a default demo user profile menu. |
| **REQ-02** | Meetings library & navigation | `routers/meetings.py`, `services/meeting_service.py` | `app/meetings/page.tsx`, `features/meetings/MeetingsLibrary.tsx` | Fireflies-style sidebar, top bar, `My Meetings` / `All Meetings` / `Uploads` tabs, date-grouped rows with title, date, duration, and participant avatars. |
| **REQ-03** | Meeting search, filtering & sorting | `services/meeting_service.py` | `features/meetings/MeetingsFilterBar.tsx` | Server-side filtering by `q`, `participant`, `date_from`, `date_to`, `source_type`, deterministic recency `sort`, pagination, debounced search, URL query sync. |
| **REQ-04** | Meeting CRUD & delete confirmation | `routers/meetings.py`, `services/meeting_service.py` | `features/meetings/MeetingFormDialog.tsx`, `DeleteMeetingDialog.tsx` | Create manual meeting, edit title/date/language/participants, delete meeting with confirmation dialog; cascades cleanly in SQLite. |
| **REQ-05** | Transcript import (TXT & JSON) | `routers/meetings.py`, `services/import_service.py`, `utils/transcript_parser.py` | `features/meetings/ImportMeetingDialog.tsx` | Paste or upload `.txt` / `.json`; validate size/format/dialogue/timestamps; preview parsed segments; atomic DB transaction with full rollback on error. |
| **REQ-06** | Meeting detail — Fireflies Notepad | `routers/meetings.py`, `routers/transcripts.py`, `routers/summaries.py` | `app/meetings/[id]/page.tsx`, `features/notepad/NotepadWorkspace.tsx` | Two-panel independently scrolling layout (Summary/Notes left, Transcript right), collapsible utility sidebar, top header with metadata and actions. |
| **REQ-07** | Interactive transcript & editing | `routers/transcripts.py`, `services/transcript_service.py` | `features/transcript/TranscriptPanel.tsx`, `TranscriptSegmentRow.tsx` | Speaker avatars/labels, `MM:SS` timestamps, click segment to seek, inline edit text with persistence across reload. |
| **REQ-08** | Media player & dual playback modes | Static `/public/audio/*` (flagship) | `features/playback/PlaybackContext.tsx`, `MediaPlayerBar.tsx` | Play/pause, seek scrubber, `-15s`/`+15s`, speed (`0.75x`–`2x`), real `<audio>` clock when `media_url` exists, clearly labeled `Simulated Playback` otherwise. |
| **REQ-09** | Bidirectional playback sync | — | `features/playback/PlaybackContext.tsx`, `features/transcript/TranscriptPanel.tsx` | Clicking segment/chapter/action-source/bookmark seeks player; seeking/playing highlights active segment and auto-scrolls; manual scroll pauses auto-scroll with `Follow Playback` pill; `?t=ms` deep link seeks on load. |
| **REQ-10** | Transcript search (in-meeting) | — | `features/transcript/TranscriptSearchBar.tsx`, `HighlightedText.tsx` | Case-insensitive search, safe React text-node highlights (no `dangerouslySetInnerHTML`), match count (`1/6`), next/prev navigation, scroll & timestamp jump, handles special chars & empty results. |
| **REQ-11** | Meeting summaries (seeded/extractive/editable) | `routers/summaries.py`, `services/summary_service.py` | `features/summary/SummaryPanel.tsx` | Overview, structured `key_points` and `decisions` (with optional source segment links), editable notes, explicit `generation_method` label, confirmation before regenerating over edits. |
| **REQ-12** | Chapters & key topics | `routers/chapters.py`, `services/chapter_service.py` | `features/chapters/ChaptersSection.tsx` | Display timestamped chapters and topic tags; click chapter to seek player and highlight transcript; create/edit/delete chapters. |
| **REQ-13** | Action items CRUD & traceability | `routers/action_items.py`, `services/action_item_service.py` | `features/action-items/ActionItemsSection.tsx` | Create, edit description/assignee/due date, complete (sets `completed_at`), reopen (clears `completed_at`), delete, click source timestamp to jump to transcript; optimistic updates with rollback on error. |
| **REQ-14** | Seeded realistic dataset | `seeds/seed.py`, `seeds/data/*.py` | — | 8 realistic engineering/product meetings (including 1 flagship meeting with sample audio), idempotent seed script preserving user edits, never resets DB on startup. |
| **REQ-15** | SQLite schema, integrity & migrations | `app/database.py`, `app/models/*`, `alembic/` | — | `PRAGMA foreign_keys=ON` on every connection, UTC datetimes, millisecond timestamps, CHECK/UNIQUE constraints, documented indexes, Alembic migrations. |
| **REQ-16** | Loading, empty & error states | FastAPI exception handlers | `components/ui/Skeleton`, `EmptyState`, `ErrorBanner`, Toast notifications | Skeletons on fetch, clean empty states, retryable error states, success/error toast feedback. |
| **REQ-17** | Out-of-scope placeholders | — | `app/settings/page.tsx`, `app/integrations/page.tsx`, `SidebarRail.tsx` | `Settings`, `Integrations`, `AskFred`, `Voice Agents`, `Analytics` appear with clean Fireflies-aligned `Coming Soon` / `Demo Mode` states without fake backend claims. |

---

## 2. Recommended Bonus Requirements (Implemented After Mandatory Features)

| ID | Requirement | Backend Module(s) | Frontend Module(s) | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **BON-01** | Global transcript search (FTS5) | `routers/search.py`, `services/search_service.py` | `features/search/GlobalSearchDialog.tsx`, `app/search/page.tsx` | `Ctrl+K` / `Cmd+K` dialog + `/search` page using SQLite FTS5 BM25 ranking (with safe parameterized `LIKE` fallback), handles malformed FTS syntax safely, opens `/meetings/{id}?t={ms}`. |
| **BON-02** | Timestamp-linked bookmarks | `routers/bookmarks.py`, `services/bookmark_service.py` | `features/bookmarks/BookmarksDrawer.tsx` | Create/delete bookmarks on segments with optional notes, prevent duplicate bookmark per segment, view in left utility drawer, click to seek. |
| **BON-03** | Markdown & TXT export | `routers/exports.py`, `services/export_service.py` | Notepad header `Download / Export` menu | Download `.md` or `.txt` with title, date, participants, overview, key points, decisions, chapters, action items, and timestamped transcript. |
| **BON-04** | Speaker filtering in transcript | — | `features/transcript/TranscriptPanel.tsx` | Filter visible transcript segments by participant pill inside Notepad without losing playback sync. |
| **BON-05** | Keyboard shortcuts | — | `hooks/useKeyboardShortcuts.ts` | `Ctrl/Cmd+K` (Global Search), `Space` (Play/Pause when not typing in input), `Ctrl/Cmd+F` (Transcript Search focus), `J`/`L` or `ArrowLeft`/`ArrowRight` (skip ±15s). |
| **BON-06** | Copyable timestamp URLs | — | `NotepadHeader.tsx`, `TranscriptSegmentRow.tsx` | Copy `/meetings/{id}?t={start_ms}` link to clipboard with toast confirmation; opening link seeks directly to timestamp. |

---

## 3. Explicitly Out of Scope (Not Implemented)

- Live audio/video recording, speech-to-text transcription, or meeting bots.
- Real OAuth / authentication / multi-tenant permissions / billing.
- Live Zoom, Google Meet, Calendar, Slack, or CRM API integrations.
- Redis, Celery, WebSockets, Elasticsearch, vector databases, or microservices.
