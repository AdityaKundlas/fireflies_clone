# Implementation Plan & Roadmap

## Status Legend
- `[x]` Completed
- `[ ]` Pending
- `[!]` Blocked / Needs Input

---

## Phase 0 — Research & Planning
- [x] Inspect workspace and Git repository status (`main`, no commits yet, remote `origin` configured)
- [x] Inspect official Fireflies.ai documentation, marketing site, and authenticated `app.fireflies.ai` workspace (navigation rail, top bar, Meetings Library, Filters popover, Capture/Upload UI, Global Search `Ctrl+K`, Integrations, Settings, responsive breakpoints)
- [x] Document verified product behavior & design tokens (`docs/product-research.md`)
- [x] Create requirements traceability matrix (`docs/requirements.md`)
- [x] Finalize system architecture (`docs/architecture.md`)
- [x] Finalize SQLite schema, constraints, indexes, and ER diagram (`docs/database.md`)
- [x] Finalize REST API contracts (`docs/api.md`)
- [x] Document key architectural decisions (`docs/decisions.md`)
- [ ] **Gate:** User review and approval of Phase 0 plan

---

## Phase 1 — Foundation (`feat/backend-foundation`)
- [x] Add root `.gitignore` and `.env.example` files (`frontend/.env.example`, `backend/.env.example`)
- [x] Initialize `backend/` (FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, pytest)
- [x] Configure SQLite engine (`PRAGMA foreign_keys=ON`, `busy_timeout`, `WAL` mode)
- [x] Implement SQLAlchemy ORM models (`Meeting`, `Participant`, `TranscriptSegment`, `Summary`, `ActionItem`, `Chapter`, `Bookmark`)
- [x] Create initial Alembic migration (tables, constraints, indexes, FTS5 virtual table & triggers)
- [x] Create realistic idempotent seed fixtures (`backend/seeds/seed.py` + 8 engineering/product meetings + 1 flagship sample `.wav` audio)
- [x] Initialize `frontend/` (Next.js App Router, TypeScript strict, Tailwind CSS, Lucide icons, TanStack Query, Radix UI primitives)

---

## Phase 2 — Backend Core API (`feat/backend-api`)
- [x] Implement `/health` endpoint
- [x] Implement Meeting CRUD, filtering (`q`, `participant`, `date_from`, `date_to`, `source_type`), deterministic pagination & sorting
- [x] Implement Transcript parser (`.txt` & `.json`) and atomic `POST /api/v1/meetings/import` (+ `/import/preview`)
- [x] Implement Transcript segment CRUD & boundary validation
- [x] Implement Summary CRUD & deterministic extractive generator (with manual-edit protection)
- [x] Implement Chapters CRUD
- [x] Implement Action Items CRUD & status/completed_at transitions
- [x] Write unit & integration tests with `pytest` (separate test SQLite DB) and verify all pass

---

## Phase 3 — Frontend Workspace & Meetings Library (`feature/development`)
- [x] Configure Fireflies design tokens (colors, `Inter` font, spacing, radii, shadows) in Tailwind / CSS variables
- [x] Implement workspace shell (`SidebarRail`, `TopHeaderBar`, default user profile menu, Coming Soon nav items)
- [x] Implement Meetings Library (`My Meetings`, `All Meetings`, `Uploads`, `Manual Notes`, date-grouped rows, hover `...` menu, `Details >` drawer)
- [x] Implement URL-synced debounced search, participant filter, date range filter, sort, pagination
- [x] Implement Create Manual Meeting, Import Transcript (paste/upload + preview), Edit Metadata, and Delete Confirmation dialogs
- [x] Implement loading skeletons, empty states, retryable error states, toast notifications, and `/integrations` + `/settings` views

---

## Phase 4 — Meeting Detail: Fireflies Notepad (`feature/development`)
- [x] Implement Notepad header (breadcrumb, metadata, `⋯` menu, copy link, edit/delete, split/notes/transcript view modes)
- [x] Implement two-panel independently scrolling workspace + collapsible left utility rail (`Index`, `Speakers`, `Info`)
- [x] Implement `PlaybackContext` (authoritative `<audio>` clock + clearly labeled `Simulated Playback` fallback + `?t=ms` URL deep-link)
- [x] Implement `MediaPlayerBar` (Play/Pause, seek scrubber, `-15s`/`+15s`, speed `0.75x–2x`)
- [x] Implement bidirectional sync + auto-scroll with manual-scroll suspension & `Follow Playback` pill
- [x] Implement case-insensitive transcript search with safe React highlights, match counter (`1/N`), next/prev navigation
- [x] Implement inline transcript segment editing
- [x] Implement Summary panel (`Overview`, `Key Points`, `Decisions` with timestamp links), Chapters section, and optimistic Action Items CRUD

---

## Phase 5 — Bonus Differentiation (`feature/development`)
- [x] Implement backend SQLite FTS5 global search (`GET /api/v1/search`) with safe query sanitization and `LIKE` fallback
- [x] Implement `Ctrl+K` / `Cmd+K` Global Search dialog & `/search` page
- [x] Implement Bookmarks backend endpoints + Notepad Bookmarks utility panel & bottom-bar quick markers
- [x] Implement Markdown & TXT meeting export (`GET /api/v1/meetings/{id}/export`)
- [x] Implement speaker filtering inside Notepad & keyboard shortcuts (`Space`, `Ctrl+F`, `←`/`→`)
- [x] Implement `/integrations` and `/settings` Fireflies-styled placeholder pages

---

## Phase 6 — Quality Assurance
- [x] Run full `pytest` suite (`20 passed`)
- [x] Run `tsc --noEmit` and ESLint on `frontend/` (`0` errors, `0` warnings)
- [x] Run Vitest unit tests for playback calculations / active segment / timestamp formatting (`5 passed`)
- [x] Run Playwright E2E tests covering critical user journeys against isolated test DB (`1 passed`)
- [x] Verify production `next build` (`NEXT_DIST_DIR=.next-e2e`) and live browser visual checks against Fireflies references

---

## Phase 6.5 — Bonus Enhancements (`feature/development`)
- [x] **Priority 1 — AskFred AI-Powered Meeting Q&A:**
  - [x] Milestone A: Gemini OpenAI-compatible backend (`gemini-3.5-flash-lite`), grounded prompt & citation validator, intelligent FTS5 + metadata fallback, bounded rate/concurrency limiters, and 6 mocked/fallback `pytest` suites
  - [x] Milestone B: `AskFredPanel`, suggested questions, clickable `PlaybackContext` timestamp citations, tab/meeting conversation isolation, Vitest & Playwright E2E coverage, and live Gemini verification
- [ ] **Priority 2:** Meeting tags and topic-based filtering
- [ ] **Priority 3:** PDF export
- [ ] **Priority 4:** Realistic synthetic spoken meeting audio aligned with transcript timestamps
- [ ] **Priority 5:** Transcript highlights and comments (time permitting)

---

## Phase 7 — Delivery & Deployment Prep
- [ ] Finalize `README.md` (with real screenshots of the running app) and `docs/interview-guide.md`
- [ ] Prepare deployment config (Docker/Render/Vercel configs & `.env.example` verification)
- [ ] Deploy only upon explicit user approval; verify live health, persistence across restart, deep links, and CORS

---

## Risks & Open Questions

1. **Empty Live Account for Populated Notepad View:** Authenticated `app.fireflies.ai` was inspected for shell dimensions, Meetings Library filters, Upload UI, Global Search `Ctrl+K`, Integrations, Settings, and responsive breakpoints (`1440×900`, `1024×768`, `768×900`). Because the account had 0 meetings, populated meeting rows, `...` context menus, and the Fireflies Notepad two-panel detail view rely on the verified `guide.fireflies.ai` product screenshots.
2. **Sample Audio Asset:** We can generate an original short `.wav` audio clip for the flagship seeded meeting so real `<audio>` playback works out of the box with zero external dependencies.
3. **Python 3.14 Compatibility:** Local Python is `3.14.6`. We will verify `fastapi`, `sqlalchemy`, `pydantic`, `alembic`, and `pytest` wheel availability during Phase 1 setup.
4. **Commit Timing for Phase 0 Docs:** Per Git workflow rules, `.gitignore` should be created before the initial commit, and no commits will be made until approved.
