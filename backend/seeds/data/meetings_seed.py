"""Realistic seeded meeting fixtures for the Fireflies.ai post-meeting workspace."""

from datetime import date, datetime

SEED_MEETINGS: list[dict] = [
    {
        "seed_key": "seed-sprint-planning-q4",
        "title": "Engineering Sprint Planning — Q4 Release",
        "meeting_date": datetime(2026, 12, 12, 9, 30, 0),
        "duration_ms": 90000,
        "media_url": "/audio/sprint-planning-sample.wav",
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Aditya Kundlas",
                "email": "aditya@arcfront.dev",
                "avatar_color": "#6B4EFF",
                "role": "Engineering Lead",
            },
            {
                "name": "Rahul Verma",
                "email": "rahul@arcfront.dev",
                "avatar_color": "#0EA5E9",
                "role": "Backend Engineer",
            },
            {
                "name": "Priya Nair",
                "email": "priya@arcfront.dev",
                "avatar_color": "#10B981",
                "role": "Frontend Engineer",
            },
            {
                "name": "Sneha Kapoor",
                "email": "sneha@arcfront.dev",
                "avatar_color": "#F59E0B",
                "role": "Product Designer",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Aditya Kundlas",
                "start_ms": 0,
                "end_ms": 7500,
                "text": "Good morning everyone. Today's goal is locking the Q4 release scope for our meeting workspace and agreeing on API contracts.",
            },
            {
                "sequence_number": 2,
                "speaker": "Rahul Verma",
                "start_ms": 7500,
                "end_ms": 15500,
                "text": "On the backend, the SQLite schema with foreign key enforcement and Alembic migrations is ready. We should keep pagination deterministic using meeting date and ID.",
            },
            {
                "sequence_number": 3,
                "speaker": "Priya Nair",
                "start_ms": 15500,
                "end_ms": 23500,
                "text": "That helps a lot on the frontend. With stable pagination and TanStack Query keys tied to URL search params, refreshing the Meetings Library won't lose filters.",
            },
            {
                "sequence_number": 4,
                "speaker": "Aditya Kundlas",
                "start_ms": 23500,
                "end_ms": 31000,
                "text": "Agreed. Let's make sure the import endpoint runs inside a single atomic transaction so malformed transcripts never leave partial rows behind.",
            },
            {
                "sequence_number": 5,
                "speaker": "Rahul Verma",
                "start_ms": 31000,
                "end_ms": 39000,
                "text": "Already planned. If any timestamp is out of order or dialogue is empty, we roll back immediately and return a structured 400 validation error.",
            },
            {
                "sequence_number": 6,
                "speaker": "Sneha Kapoor",
                "start_ms": 39000,
                "end_ms": 47000,
                "text": "For the Fireflies Notepad screen, we should keep the 56-pixel icon rail, independent scrolling on summary and transcript panels, and a persistent bottom player.",
            },
            {
                "sequence_number": 7,
                "speaker": "Priya Nair",
                "start_ms": 47000,
                "end_ms": 55500,
                "text": "I'm implementing a single PlaybackContext that switches cleanly between real HTML audio and simulated playback when no audio file exists.",
            },
            {
                "sequence_number": 8,
                "speaker": "Aditya Kundlas",
                "start_ms": 55500,
                "end_ms": 63500,
                "text": "Make sure clicking an action item source timestamp or a chapter immediately seeks the player and highlights the corresponding transcript segment.",
            },
            {
                "sequence_number": 9,
                "speaker": "Rahul Verma",
                "start_ms": 63500,
                "end_ms": 71000,
                "text": "I'll also add SQLite FTS5 indexing with BM25 ranking for Ctrl+K global search, plus a parameterized LIKE fallback just in case.",
            },
            {
                "sequence_number": 10,
                "speaker": "Sneha Kapoor",
                "start_ms": 71000,
                "end_ms": 78500,
                "text": "Let's finalize the purple highlight tokens and keyboard shortcuts so Power Users can jump between search matches without touching the mouse.",
            },
            {
                "sequence_number": 11,
                "speaker": "Priya Nair",
                "start_ms": 78500,
                "end_ms": 85000,
                "text": "I'll complete the Playwright end-to-end tests for playback sync, action item persistence, and transcript search before Friday.",
            },
            {
                "sequence_number": 12,
                "speaker": "Aditya Kundlas",
                "start_ms": 85000,
                "end_ms": 90000,
                "text": "Great alignment team. Rahul, please ship the API integration tests by Wednesday, and Priya, share the Notepad prototype tomorrow.",
            },
        ],
        "summary": {
            "overview": (
                "The engineering and design team finalized the Q4 release plan for the post-meeting "
                "Fireflies workspace, locking deterministic SQLite pagination, atomic transcript imports, "
                "a single-clock PlaybackContext for bidirectional transcript sync, and FTS5 global search."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Meetings Library pagination uses deterministic (meeting_date DESC, id DESC) ordering synced with URL params.",
                    "source_sequence": 2,
                    "timestamp_ms": 7500,
                },
                {
                    "text": "Transcript imports execute atomically in a single transaction with rollback on invalid timestamps or empty dialogue.",
                    "source_sequence": 4,
                    "timestamp_ms": 23500,
                },
                {
                    "text": "Notepad layout pairs a 56px icon rail with independently scrolling Summary and Transcript panels plus a persistent media bar.",
                    "source_sequence": 6,
                    "timestamp_ms": 39000,
                },
                {
                    "text": "Global search leverages SQLite FTS5 with BM25 ranking and a safe parameterized LIKE fallback.",
                    "source_sequence": 9,
                    "timestamp_ms": 63500,
                },
            ],
            "decisions": [
                {
                    "text": "Use a single PlaybackContext clock driving both real HTML audio and clearly labeled simulated playback.",
                    "source_sequence": 7,
                    "timestamp_ms": 47000,
                },
                {
                    "text": "Enforce atomic rollback on malformed transcript imports with structured 400 validation errors.",
                    "source_sequence": 5,
                    "timestamp_ms": 31000,
                },
                {
                    "text": "Link chapters, action items, and bookmarks directly to source transcript segment timestamps.",
                    "source_sequence": 8,
                    "timestamp_ms": 55500,
                },
            ],
        },
        "chapters": [
            {
                "title": "Q4 Scope & Pagination Contracts",
                "description": "Aligning on deterministic sorting, URL state, and API boundaries.",
                "start_ms": 0,
                "end_ms": 23500,
            },
            {
                "title": "Atomic Transcript Import Guarantees",
                "description": "Validation rules and single-transaction rollback guarantees.",
                "start_ms": 23500,
                "end_ms": 39000,
            },
            {
                "title": "Notepad Layout & Playback Sync",
                "description": "Two-panel workspace, 56px rail, and centralized PlaybackContext.",
                "start_ms": 39000,
                "end_ms": 63500,
            },
            {
                "title": "FTS5 Global Search & QA Timeline",
                "description": "Full-text indexing, keyboard navigation, and E2E test milestones.",
                "start_ms": 63500,
                "end_ms": 90000,
            },
        ],
        "action_items": [
            {
                "description": "Finalize Alembic initial migration and deterministic pagination queries",
                "assignee": "Rahul Verma",
                "source_sequence": 2,
                "status": "completed",
                "due_date": date(2026, 12, 11),
                "completed_at": datetime(2026, 12, 11, 17, 20, 0),
            },
            {
                "description": "Complete API integration tests for atomic import rollback and CRUD endpoints",
                "assignee": "Rahul Verma",
                "source_sequence": 12,
                "status": "pending",
                "due_date": date(2026, 12, 16),
                "completed_at": None,
            },
            {
                "description": "Share interactive Fireflies Notepad prototype with bidirectional PlaybackContext",
                "assignee": "Priya Nair",
                "source_sequence": 7,
                "status": "pending",
                "due_date": date(2026, 12, 13),
                "completed_at": None,
            },
            {
                "description": "Add Playwright end-to-end tests covering playback sync and action item persistence",
                "assignee": "Priya Nair",
                "source_sequence": 11,
                "status": "pending",
                "due_date": date(2026, 12, 18),
                "completed_at": None,
            },
        ],
        "bookmarks": [
            {
                "source_sequence": 4,
                "note": "Key architecture decision: atomic import transaction boundary.",
            },
            {
                "source_sequence": 7,
                "note": "Single PlaybackContext handles audio + simulated clock.",
            },
            {
                "source_sequence": 9,
                "note": "FTS5 BM25 ranking + LIKE fallback requirement.",
            },
        ],
    },
    {
        "seed_key": "seed-roadmap-review-h1",
        "title": "Product Roadmap Review — H1 Priorities",
        "meeting_date": datetime(2026, 12, 11, 14, 0, 0),
        "duration_ms": 300000,
        "media_url": None,
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Aditya Kundlas",
                "email": "aditya@arcfront.dev",
                "avatar_color": "#6B4EFF",
                "role": "Engineering Lead",
            },
            {
                "name": "Meera Iyer",
                "email": "meera@arcfront.dev",
                "avatar_color": "#EC4899",
                "role": "Product Manager",
            },
            {
                "name": "Sneha Kapoor",
                "email": "sneha@arcfront.dev",
                "avatar_color": "#F59E0B",
                "role": "Product Designer",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Meera Iyer",
                "start_ms": 0,
                "end_ms": 48000,
                "text": "Let's review our top H1 roadmap themes based on customer interviews: faster transcript search, reliable action item tracking, and clean Markdown exports.",
            },
            {
                "sequence_number": 2,
                "speaker": "Aditya Kundlas",
                "start_ms": 48000,
                "end_ms": 102000,
                "text": "Global search across all transcripts is already scoped with SQLite FTS5. That solves the biggest complaint from engineering managers looking for past decisions.",
            },
            {
                "sequence_number": 3,
                "speaker": "Sneha Kapoor",
                "start_ms": 102000,
                "end_ms": 160000,
                "text": "Customers also asked for clickable source timestamps on every action item so they don't have to re-read an entire 30-minute transcript for context.",
            },
            {
                "sequence_number": 4,
                "speaker": "Meera Iyer",
                "start_ms": 160000,
                "end_ms": 225000,
                "text": "Let's prioritize source-linked action items and Markdown/TXT exports ahead of CRM integrations, which can stay marked as Coming Soon for now.",
            },
            {
                "sequence_number": 5,
                "speaker": "Aditya Kundlas",
                "start_ms": 225000,
                "end_ms": 300000,
                "text": "Makes complete sense. Meera, please update the H1 priority doc, and Sneha will finalize the export menu placement in the Notepad header.",
            },
        ],
        "summary": {
            "overview": (
                "Product and Engineering aligned on H1 priorities, placing workspace-wide transcript search, "
                "source-linked action items, and Markdown/TXT exports ahead of external CRM integrations."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Customer interviews highlighted global search, action item traceability, and clean exports as top asks.",
                    "source_sequence": 1,
                    "timestamp_ms": 0,
                },
                {
                    "text": "Source-linked action items reduce time spent re-reading full transcripts.",
                    "source_sequence": 3,
                    "timestamp_ms": 102000,
                },
            ],
            "decisions": [
                {
                    "text": "Prioritize FTS5 global search, timestamp-linked action items, and Markdown/TXT export over CRM integrations.",
                    "source_sequence": 4,
                    "timestamp_ms": 160000,
                }
            ],
        },
        "chapters": [
            {
                "title": "Customer Interview Themes",
                "description": "Top three workflow bottlenecks reported by pilot teams.",
                "start_ms": 0,
                "end_ms": 102000,
            },
            {
                "title": "H1 Feature Sequencing",
                "description": "Prioritizing core workspace intelligence before third-party syncs.",
                "start_ms": 102000,
                "end_ms": 300000,
            },
        ],
        "action_items": [
            {
                "description": "Publish updated H1 product priority matrix reflecting export and search focus",
                "assignee": "Meera Iyer",
                "source_sequence": 5,
                "status": "completed",
                "due_date": date(2026, 12, 12),
                "completed_at": datetime(2026, 12, 12, 10, 15, 0),
            },
            {
                "description": "Specify Notepad header export menu placement for MD and TXT downloads",
                "assignee": "Sneha Kapoor",
                "source_sequence": 5,
                "status": "pending",
                "due_date": date(2026, 12, 15),
                "completed_at": None,
            },
        ],
        "bookmarks": [
            {
                "source_sequence": 4,
                "note": "Roadmap decision: CRM integrations stay Coming Soon.",
            }
        ],
    },
    {
        "seed_key": "seed-api-architecture-sqlite",
        "title": "API Architecture Discussion — SQLite & FTS5",
        "meeting_date": datetime(2026, 12, 10, 11, 0, 0),
        "duration_ms": 360000,
        "media_url": None,
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Aditya Kundlas",
                "email": "aditya@arcfront.dev",
                "avatar_color": "#6B4EFF",
                "role": "Engineering Lead",
            },
            {
                "name": "Rahul Verma",
                "email": "rahul@arcfront.dev",
                "avatar_color": "#0EA5E9",
                "role": "Backend Engineer",
            },
            {
                "name": "Karan Mehta",
                "email": "karan@arcfront.dev",
                "avatar_color": "#8B5CF6",
                "role": "Platform Engineer",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Rahul Verma",
                "start_ms": 0,
                "end_ms": 65000,
                "text": "Let's verify SQLite concurrency and durability settings. Every SQLAlchemy connection must execute PRAGMA foreign_keys=ON and busy_timeout=5000.",
            },
            {
                "sequence_number": 2,
                "speaker": "Karan Mehta",
                "start_ms": 65000,
                "end_ms": 135000,
                "text": "Enabling WAL journal mode on the persistent mounted volume prevents readers from blocking during transcript imports or summary edits.",
            },
            {
                "sequence_number": 3,
                "speaker": "Aditya Kundlas",
                "start_ms": 135000,
                "end_ms": 210000,
                "text": "Watch out for SQLite cascade deletes and FTS5 triggers. If deleting a parent meeting skips row triggers on segments, search results could return stale hits.",
            },
            {
                "sequence_number": 4,
                "speaker": "Rahul Verma",
                "start_ms": 210000,
                "end_ms": 290000,
                "text": "Good catch. We'll both register FTS triggers and explicitly delete child transcript segments inside delete_meeting before deleting the meeting row.",
            },
            {
                "sequence_number": 5,
                "speaker": "Karan Mehta",
                "start_ms": 290000,
                "end_ms": 360000,
                "text": "Also remember to sanitize FTS5 user input by quoting search tokens so hyphens or stray operators never throw a syntax error.",
            },
        ],
        "summary": {
            "overview": (
                "Backend and platform engineers reviewed SQLite reliability settings, WAL concurrency, "
                "FTS5 trigger synchronization during cascade deletions, and query input sanitization."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "WAL mode and 5000ms busy_timeout allow concurrent reads during writes on persistent storage.",
                    "source_sequence": 2,
                    "timestamp_ms": 65000,
                },
                {
                    "text": "Deleting segments explicitly before parent meeting deletion guarantees FTS5 delete triggers fire.",
                    "source_sequence": 4,
                    "timestamp_ms": 210000,
                },
            ],
            "decisions": [
                {
                    "text": "Quote sanitized search tokens before passing user queries to FTS5 MATCH.",
                    "source_sequence": 5,
                    "timestamp_ms": 290000,
                }
            ],
        },
        "chapters": [
            {
                "title": "SQLite Pragmas & WAL Mode",
                "description": "Foreign key enforcement and concurrent read/write tuning.",
                "start_ms": 0,
                "end_ms": 135000,
            },
            {
                "title": "FTS5 Trigger Sync & Sanitization",
                "description": "Preventing orphaned search rows and malformed query crashes.",
                "start_ms": 135000,
                "end_ms": 360000,
            },
        ],
        "action_items": [
            {
                "description": "Add FTS5 token sanitizer and integration test for hyphenated queries",
                "assignee": "Rahul Verma",
                "source_sequence": 5,
                "status": "pending",
                "due_date": date(2026, 12, 15),
                "completed_at": None,
            },
            {
                "description": "Verify persistent volume mount and WAL file permissions in deployment config",
                "assignee": "Karan Mehta",
                "source_sequence": 2,
                "status": "completed",
                "due_date": date(2026, 12, 11),
                "completed_at": datetime(2026, 12, 11, 14, 0, 0),
            },
        ],
        "bookmarks": [],
    },
    {
        "seed_key": "seed-incident-retro-cache",
        "title": "Production Incident Retrospective — Cache Stampede",
        "meeting_date": datetime(2026, 12, 8, 16, 30, 0),
        "duration_ms": 420000,
        "media_url": None,
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Karan Mehta",
                "email": "karan@arcfront.dev",
                "avatar_color": "#8B5CF6",
                "role": "Platform Engineer",
            },
            {
                "name": "Rahul Verma",
                "email": "rahul@arcfront.dev",
                "avatar_color": "#0EA5E9",
                "role": "Backend Engineer",
            },
            {
                "name": "Aditya Kundlas",
                "email": "aditya@arcfront.dev",
                "avatar_color": "#6B4EFF",
                "role": "Engineering Lead",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Karan Mehta",
                "start_ms": 0,
                "end_ms": 90000,
                "text": "At 08:14 UTC Tuesday, p99 latency on the meetings list endpoint spiked to 2.4 seconds for six minutes after an unindexed filter query hit peak traffic.",
            },
            {
                "sequence_number": 2,
                "speaker": "Rahul Verma",
                "start_ms": 90000,
                "end_ms": 195000,
                "text": "The root cause was an N+1 participant query combined with missing composite indexing on meeting_date and id, plus an unbounded page limit of 500.",
            },
            {
                "sequence_number": 3,
                "speaker": "Aditya Kundlas",
                "start_ms": 195000,
                "end_ms": 310000,
                "text": "Let's cap pagination limit at 100, add selectinload for participants, and verify our composite index ix_meetings_date_id covers recency sorting.",
            },
            {
                "sequence_number": 4,
                "speaker": "Karan Mehta",
                "start_ms": 310000,
                "end_ms": 420000,
                "text": "I'll add an automated latency regression check to our integration suite so N+1 queries fail CI immediately.",
            },
        ],
        "summary": {
            "overview": (
                "Post-incident review of Tuesday's p99 latency spike, tracing the cause to N+1 participant "
                "loading and unbounded pagination limits, and locking preventive indexing and query caps."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Root cause was N+1 participant lookups paired with a 500-item page limit.",
                    "source_sequence": 2,
                    "timestamp_ms": 90000,
                }
            ],
            "decisions": [
                {
                    "text": "Cap API pagination limit at 100 and enforce eager selectinload for meeting participants.",
                    "source_sequence": 3,
                    "timestamp_ms": 195000,
                }
            ],
        },
        "chapters": [
            {
                "title": "Incident Timeline & Root Cause",
                "description": "Reviewing the 08:14 UTC spike and query profile.",
                "start_ms": 0,
                "end_ms": 195000,
            },
            {
                "title": "Corrective Safeguards",
                "description": "Pagination caps, composite indexes, and N+1 guards.",
                "start_ms": 195000,
                "end_ms": 420000,
            },
        ],
        "action_items": [
            {
                "description": "Cap pagination limit parameter at 100 across all list endpoints",
                "assignee": "Rahul Verma",
                "source_sequence": 3,
                "status": "completed",
                "due_date": date(2026, 12, 9),
                "completed_at": datetime(2026, 12, 9, 16, 0, 0),
            },
            {
                "description": "Add SQL query count assertion test for GET /api/v1/meetings",
                "assignee": "Karan Mehta",
                "source_sequence": 4,
                "status": "pending",
                "due_date": date(2026, 12, 17),
                "completed_at": None,
            },
        ],
        "bookmarks": [],
    },
    {
        "seed_key": "seed-customer-onboarding-feedback",
        "title": "Customer Onboarding Feedback — Enterprise Pilot",
        "meeting_date": datetime(2026, 12, 6, 15, 0, 0),
        "duration_ms": 270000,
        "media_url": None,
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Meera Iyer",
                "email": "meera@arcfront.dev",
                "avatar_color": "#EC4899",
                "role": "Product Manager",
            },
            {
                "name": "Elena Rostova",
                "email": "elena@northstar.io",
                "avatar_color": "#14B8A6",
                "role": "Pilot Customer Lead",
            },
            {
                "name": "Priya Nair",
                "email": "priya@arcfront.dev",
                "avatar_color": "#10B981",
                "role": "Frontend Engineer",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Elena Rostova",
                "start_ms": 0,
                "end_ms": 85000,
                "text": "Our team loved jumping from a transcript search hit straight to the audio timestamp. However, when pasting plain text notes without timestamps, people weren't sure if timings were real.",
            },
            {
                "sequence_number": 2,
                "speaker": "Priya Nair",
                "start_ms": 85000,
                "end_ms": 175000,
                "text": "That's super helpful feedback. We will label estimated timestamps and simulated playback clearly in both the import preview and the media player bar.",
            },
            {
                "sequence_number": 3,
                "speaker": "Meera Iyer",
                "start_ms": 175000,
                "end_ms": 270000,
                "text": "Elena, would keyboard shortcuts for pausing and skipping 15 seconds while editing action items also speed up your post-call review?",
            },
            {
                "sequence_number": 4,
                "speaker": "Elena Rostova",
                "start_ms": 220000,
                "end_ms": 270000,
                "text": "Yes, as long as Space doesn't trigger play/pause when I'm actually typing inside an action item or transcript editor.",
            },
        ],
        "summary": {
            "overview": (
                "Pilot onboarding feedback session with Northstar highlighting the value of timestamp deep-links "
                "and surfacing UX requirements for simulated playback labels and input-safe keyboard shortcuts."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Estimated timestamps and simulated playback must be clearly labeled to avoid misleading users.",
                    "source_sequence": 2,
                    "timestamp_ms": 85000,
                }
            ],
            "decisions": [
                {
                    "text": "Ignore global Space/playback shortcuts whenever focus is inside an input, textarea, or editable transcript field.",
                    "source_sequence": 4,
                    "timestamp_ms": 220000,
                }
            ],
        },
        "chapters": [
            {
                "title": "Import Transparency & Simulated Clock UX",
                "description": "Labeling estimated timings cleanly during import and playback.",
                "start_ms": 0,
                "end_ms": 175000,
            },
            {
                "title": "Safe Keyboard Shortcuts",
                "description": "Preventing shortcut collisions during inline editing.",
                "start_ms": 175000,
                "end_ms": 270000,
            },
        ],
        "action_items": [
            {
                "description": "Add 'Simulated Playback' badge on MediaPlayerBar when media_url is null",
                "assignee": "Priya Nair",
                "source_sequence": 2,
                "status": "pending",
                "due_date": date(2026, 12, 14),
                "completed_at": None,
            }
        ],
        "bookmarks": [],
    },
    {
        "seed_key": "seed-design-system-review",
        "title": "Design System Review — Fireflies Notepad Tokens",
        "meeting_date": datetime(2026, 12, 3, 10, 30, 0),
        "duration_ms": 240000,
        "media_url": None,
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Sneha Kapoor",
                "email": "sneha@arcfront.dev",
                "avatar_color": "#F59E0B",
                "role": "Product Designer",
            },
            {
                "name": "Priya Nair",
                "email": "priya@arcfront.dev",
                "avatar_color": "#10B981",
                "role": "Frontend Engineer",
            },
            {
                "name": "Aditya Kundlas",
                "email": "aditya@arcfront.dev",
                "avatar_color": "#6B4EFF",
                "role": "Engineering Lead",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Sneha Kapoor",
                "start_ms": 0,
                "end_ms": 80000,
                "text": "Let's avoid generic SaaS gradients and oversized cards. Fireflies uses crisp 1-pixel #E5E7EB borders, Inter typography at 14px, and #6B4EFF violet accents.",
            },
            {
                "sequence_number": 2,
                "speaker": "Priya Nair",
                "start_ms": 80000,
                "end_ms": 160000,
                "text": "I'll centralize those values into CSS variables in globals.css so dialogs, dropdowns, and transcript highlights share identical contrast and radii.",
            },
            {
                "sequence_number": 3,
                "speaker": "Aditya Kundlas",
                "start_ms": 160000,
                "end_ms": 240000,
                "text": "Also make sure transcript search highlighting uses React text nodes rather than raw HTML injection so special characters like angle brackets render safely.",
            },
        ],
        "summary": {
            "overview": (
                "Reviewed the centralized design token system matching Fireflies.ai's compact light workspace, "
                "restrained shadows, Inter typography, and safe React text highlighting."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Design tokens lock 1px #E5E7EB hairlines, 14px Inter body text, and #6B4EFF purple accents.",
                    "source_sequence": 1,
                    "timestamp_ms": 0,
                }
            ],
            "decisions": [
                {
                    "text": "Render search highlights exclusively via split React text nodes with zero HTML injection.",
                    "source_sequence": 3,
                    "timestamp_ms": 160000,
                }
            ],
        },
        "chapters": [
            {
                "title": "Visual Fidelity & Token Centralization",
                "description": "Aligning borders, typography, and purple accent states.",
                "start_ms": 0,
                "end_ms": 160000,
            },
            {
                "title": "Safe Highlight Rendering",
                "description": "XSS-safe React text node segmentation for transcript search.",
                "start_ms": 160000,
                "end_ms": 240000,
            },
        ],
        "action_items": [
            {
                "description": "Define Fireflies CSS design tokens in frontend/src/app/globals.css",
                "assignee": "Priya Nair",
                "source_sequence": 2,
                "status": "pending",
                "due_date": date(2026, 12, 13),
                "completed_at": None,
            }
        ],
        "bookmarks": [],
    },
    {
        "seed_key": "seed-weekly-team-standup",
        "title": "Weekly Team Standup — Core Platform",
        "meeting_date": datetime(2026, 11, 28, 9, 15, 0),
        "duration_ms": 180000,
        "media_url": None,
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Aditya Kundlas",
                "email": "aditya@arcfront.dev",
                "avatar_color": "#6B4EFF",
                "role": "Engineering Lead",
            },
            {
                "name": "Rahul Verma",
                "email": "rahul@arcfront.dev",
                "avatar_color": "#0EA5E9",
                "role": "Backend Engineer",
            },
            {
                "name": "Priya Nair",
                "email": "priya@arcfront.dev",
                "avatar_color": "#10B981",
                "role": "Frontend Engineer",
            },
            {
                "name": "Karan Mehta",
                "email": "karan@arcfront.dev",
                "avatar_color": "#8B5CF6",
                "role": "Platform Engineer",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Rahul Verma",
                "start_ms": 0,
                "end_ms": 45000,
                "text": "This week I finished the participant and chapter endpoints and verified cross-meeting foreign key rejection in pytest.",
            },
            {
                "sequence_number": 2,
                "speaker": "Priya Nair",
                "start_ms": 45000,
                "end_ms": 95000,
                "text": "I wired up the Meetings Library filter bar with debounced search and URL query persistence.",
            },
            {
                "sequence_number": 3,
                "speaker": "Karan Mehta",
                "start_ms": 95000,
                "end_ms": 140000,
                "text": "Health check endpoint and persistent disk configuration are verified. Next up is staging CORS validation.",
            },
            {
                "sequence_number": 4,
                "speaker": "Aditya Kundlas",
                "start_ms": 140000,
                "end_ms": 180000,
                "text": "Awesome progress. Keep commits small and isolated per feature branch so code review stays fast.",
            },
        ],
        "summary": {
            "overview": (
                "Quick weekly platform sync covering completed backend endpoints, URL-synced frontend filters, "
                "and upcoming staging CORS verification."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Cross-meeting foreign key rejection checks are covered in pytest.",
                    "source_sequence": 1,
                    "timestamp_ms": 0,
                }
            ],
            "decisions": [
                {
                    "text": "Maintain small, feature-isolated commits and branches through release.",
                    "source_sequence": 4,
                    "timestamp_ms": 140000,
                }
            ],
        },
        "chapters": [
            {
                "title": "Engineering Status Updates",
                "description": "Backend, frontend, and infrastructure check-ins.",
                "start_ms": 0,
                "end_ms": 180000,
            }
        ],
        "action_items": [
            {
                "description": "Verify staging CORS allow_origins configuration with deployed frontend URL",
                "assignee": "Karan Mehta",
                "source_sequence": 3,
                "status": "pending",
                "due_date": date(2026, 12, 16),
                "completed_at": None,
            }
        ],
        "bookmarks": [],
    },
    {
        "seed_key": "seed-q4-performance-audit",
        "title": "Q4 Performance Review & Latency Audit",
        "meeting_date": datetime(2026, 11, 24, 17, 0, 0),
        "duration_ms": 330000,
        "media_url": None,
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Aditya Kundlas",
                "email": "aditya@arcfront.dev",
                "avatar_color": "#6B4EFF",
                "role": "Engineering Lead",
            },
            {
                "name": "Priya Nair",
                "email": "priya@arcfront.dev",
                "avatar_color": "#10B981",
                "role": "Frontend Engineer",
            },
            {
                "name": "Karan Mehta",
                "email": "karan@arcfront.dev",
                "avatar_color": "#8B5CF6",
                "role": "Platform Engineer",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Karan Mehta",
                "start_ms": 0,
                "end_ms": 105000,
                "text": "Median API response times across meeting detail and transcript endpoints are under 18 milliseconds on SQLite WAL.",
            },
            {
                "sequence_number": 2,
                "speaker": "Priya Nair",
                "start_ms": 105000,
                "end_ms": 220000,
                "text": "On the client, isolating the 100ms playback ticker from static summary cards keeps transcript auto-scroll smooth without full-page rerenders.",
            },
            {
                "sequence_number": 3,
                "speaker": "Aditya Kundlas",
                "start_ms": 220000,
                "end_ms": 330000,
                "text": "Let's document the auto-scroll pause behavior and Follow Playback button in our architecture notes before the final evaluation.",
            },
        ],
        "summary": {
            "overview": (
                "Performance audit confirming sub-20ms SQLite API median latencies and smooth client playback "
                "rendering through isolated state subscriptions."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Median backend API latency measured under 18ms on SQLite WAL.",
                    "source_sequence": 1,
                    "timestamp_ms": 0,
                },
                {
                    "text": "Separating playback timer state from static summary panels prevents unnecessary React rerenders.",
                    "source_sequence": 2,
                    "timestamp_ms": 105000,
                },
            ],
            "decisions": [
                {
                    "text": "Document auto-scroll suspension and Follow Playback restoration behavior in architecture docs.",
                    "source_sequence": 3,
                    "timestamp_ms": 220000,
                }
            ],
        },
        "chapters": [
            {
                "title": "Backend Latency Benchmarks",
                "description": "SQLite WAL endpoint measurements.",
                "start_ms": 0,
                "end_ms": 105000,
            },
            {
                "title": "Frontend Rerender Isolation",
                "description": "Keeping playback ticks lightweight in React.",
                "start_ms": 105000,
                "end_ms": 330000,
            },
        ],
        "action_items": [
            {
                "description": "Memoize static Notepad summary cards to isolate 100ms playback updates",
                "assignee": "Priya Nair",
                "source_sequence": 2,
                "status": "completed",
                "due_date": date(2026, 12, 1),
                "completed_at": datetime(2026, 12, 1, 15, 45, 0),
            }
        ],
        "bookmarks": [],
    },
]
