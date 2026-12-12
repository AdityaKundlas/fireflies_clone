# Architectural Decisions Record (ADR)

This document captures key engineering decisions, alternatives considered, trade-offs, and rationales for interview defense and long-term maintainability.

---

### ADR-01: Modular Monolith with FastAPI + SQLite
- **Problem:** Build a reliable, deployable post-meeting workspace with relational data integrity and full-text search without operational bloat.
- **Chosen Solution:** Single FastAPI service + SQLite (with WAL mode & FTS5) paired with a Next.js App Router frontend.
- **Alternatives:** Microservices (Auth/Search/Media), PostgreSQL + Elasticsearch, Django monolith.
- **Trade-offs:** Single-writer concurrency in SQLite prevents horizontal multi-instance scaling without migrating to Postgres later, but eliminates external DB/search infrastructure and fits single-instance persistent disk deployment cleanly.
- **Reason:** Matches assignment constraints, fast local iteration, zero external search/cache dependencies, and FastAPI provides clean Pydantic validation + automatic OpenAPI docs.

### ADR-02: Integer Milliseconds for Media & Segment Timestamps
- **Problem:** HTML5 `<audio>.currentTime` uses floating-point seconds, which causes rounding bugs (`0.1 + 0.2`) during segment boundary matching and URL deep-linking.
- **Chosen Solution:** Store and pass all timestamps (`start_ms`, `end_ms`, `duration_ms`, `?t=ms`) as integer milliseconds; convert at the `<audio>` boundary only (`ms / 1000` and `Math.round(seconds * 1000)`).
- **Alternatives:** Floating-point seconds everywhere or `HH:MM:SS` strings.
- **Trade-offs:** Requires a single formatting helper (`formatMsToTimestamp`) in the UI.
- **Reason:** Eliminates boundary jitter (`currentTimeMs >= start_ms && currentTimeMs < end_ms`) and keeps SQL constraints and sorting exact.

### ADR-03: Single Authoritative Clock in `PlaybackContext`
- **Problem:** Supporting both real audio playback (flagship meeting) and simulated playback (meetings without audio) risks dual conflicting timers and desynchronized UI state.
- **Chosen Solution:** Centralize playback inside a single React `PlaybackContext` per meeting. When `media_url` is present and loads, `<audio>` `timeupdate` / `requestAnimationFrame` drives `currentTimeMs`. Otherwise, a single `setInterval` advances a simulated clock and displays an explicit `Simulated Playback` badge.
- **Alternatives:** Redux store or independent timers inside `MediaPlayerBar` and `TranscriptPanel`.
- **Trade-offs:** Context consumers re-render on time ticks unless memoized/isolated properly; mitigated by keeping playback UI isolated from static summary/header subtrees.
- **Reason:** Guarantees one source of truth, clean unmount cleanup, and seamless switching between meetings.

### ADR-04: Meeting-Scoped Participants
- **Problem:** Real workspace user management and authentication are out of scope, yet meetings need speakers, avatars, roles, and action item assignees.
- **Chosen Solution:** Scope `participants` to `meeting_id` with `ON DELETE CASCADE`.
- **Alternatives:** Global `users` table with many-to-many join table.
- **Trade-offs:** Same person appears as separate rows across different meetings, requiring `DISTINCT`/name-based matching in library participant filters.
- **Reason:** Prevents accidental cross-meeting mutations when editing or deleting a meeting and keeps imports atomic and self-contained.

### ADR-05: SQLite FTS5 External-Content Table + Service Sync Fallback
- **Problem:** Global search across all transcripts should rank relevance (`BM25`) safely without SQL injection or fragile `LIKE '%q%'` full scans.
- **Chosen Solution:** External-content `FTS5` virtual table (`transcript_segments_fts`) kept in sync via triggers + explicit cleanup on meeting deletion, with query sanitization (token quoting) and a parameterized `LIKE` fallback if an environment lacks FTS5.
- **Alternatives:** Pure SQL `LIKE` or external search engine (Elasticsearch/Meilisearch).
- **Trade-offs:** Requires careful sync verification when cascade-deleting parent meetings in SQLite.
- **Reason:** Fast, zero-dependency, built directly into SQLite, and resilient against malformed search syntax (`AND`, `OR`, quotes, hyphens).

### ADR-06: Optimistic UI Updates for Action Items Only
- **Problem:** Toggling action item completion should feel instant, while complex operations (meeting import, deletion) must remain strongly consistent.
- **Chosen Solution:** Use TanStack Query `onMutate` optimistic updates with snapshot rollback + error toast for action-item status toggles; use standard awaited mutations with loading indicators for imports, metadata edits, and deletes.
- **Alternatives:** Optimistic updates everywhere or no optimistic updates at all.
- **Trade-offs:** Slightly more mutation boilerplate for action items (`onMutate` / `onError` / `onSettled`).
- **Reason:** Matches user expectations for interactive checklists while keeping multi-entity state deterministic.

### ADR-07: Direct Bounded-Context LLM + Deterministic Fallback for AskFred
- **Problem:** Add grounded AskFred Q&A with clickable timestamp citations and Google Gemini integration without introducing vector databases, LangChain, or Redis, and without breaking when an API key is unavailable or free-tier quota is exhausted.
- **Chosen Solution:** Use the existing `httpx` library to call Google Gemini's OpenAI-compatible endpoint (`gemini-3.5-flash-lite`) with complete meeting context when within `24,000` chars (or meeting-scoped SQLite FTS5 excerpt selection for larger meetings), strict server-side citation ID resolution against SQLite, an in-memory sliding-window rate & concurrency limiter, session-scoped `useAskFredConversation` frontend state keyed by `meetingId`, and a clearly labeled deterministic fallback (`Meeting Data Fallback` / `Transcript Search Fallback`).
- **Alternatives:** LangChain + Chroma/FAISS embeddings + Redis rate limiting; or client-side Gemini calls; or persisting chat history tables in SQLite.
- **Trade-offs & Honest Limitations:**
  - *Direct context vs vector RAG:* Single-meeting transcripts fit comfortably inside Gemini's context window with zero embedding sync bugs; very long transcripts rely on FTS5/keyword pruning and disclose subset coverage.
  - *Citation ID validation vs factual entailment:* Resolving integer `cited_sequences` against SQLite guarantees every timestamp, speaker name, and quote belongs to an actual turn in that meeting, but does not mathematically verify every nuance of natural-language prose.
  - *Prompt-injection delimiters:* Wrapping meeting data and questions in `<meeting_data>`/`<user_question>` tags with no tool access reduces injection risk at the application boundary, though no LLM system prompt can guarantee 100% immunity against adversarial text.
  - *In-memory rate limiting:* Bounded `OrderedDict` sliding windows protect free-tier quota (~15 RPM on Google AI Studio; defaulted conservatively to 12 global / 10 per-client RPM) with zero Redis overhead, but reset on process restart and assume a single backend instance.
  - *Session conversation state:* Keeping chat threads in an epoch-guarded session store avoids schema bloat while keeping tab switching and cross-meeting isolation seamless; full browser reloads start a fresh chat.
- **Reason:** Delivers genuine Gemini-powered grounded Q&A, zero-key resilience, and verifiable timestamps inside the existing modular monolith.
