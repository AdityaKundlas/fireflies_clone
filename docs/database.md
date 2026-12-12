# Database Design (SQLite + SQLAlchemy 2.0 + Alembic)

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    MEETINGS ||--o{ PARTICIPANTS : "has"
    MEETINGS ||--o{ TRANSCRIPT_SEGMENTS : "contains"
    MEETINGS ||--|| SUMMARIES : "has"
    MEETINGS ||--o{ ACTION_ITEMS : "tracks"
    MEETINGS ||--o{ CHAPTERS : "divides into"
    MEETINGS ||--o{ BOOKMARKS : "owns"
    PARTICIPANTS ||--o{ TRANSCRIPT_SEGMENTS : "speaks"
    PARTICIPANTS o|--o{ ACTION_ITEMS : "assigned to"
    TRANSCRIPT_SEGMENTS o|--o{ ACTION_ITEMS : "source of"
    TRANSCRIPT_SEGMENTS ||--o{ BOOKMARKS : "bookmarked by"

    MEETINGS {
        int id PK
        string title
        datetime meeting_date
        int duration_ms
        string media_url
        string source_type
        string language
        string seed_key UK
        datetime created_at
        datetime updated_at
    }

    PARTICIPANTS {
        int id PK
        int meeting_id FK
        string name
        string email
        string avatar_color
        string role
    }

    TRANSCRIPT_SEGMENTS {
        int id PK
        int meeting_id FK
        int participant_id FK
        int start_ms
        int end_ms
        int sequence_number
        text text
    }

    SUMMARIES {
        int id PK
        int meeting_id FK
        text overview
        json key_points
        json decisions
        string generation_method
        datetime updated_at
    }

    ACTION_ITEMS {
        int id PK
        int meeting_id FK
        int assignee_id FK
        int source_segment_id FK
        text description
        string status
        date due_date
        datetime completed_at
        datetime created_at
        datetime updated_at
    }

    CHAPTERS {
        int id PK
        int meeting_id FK
        string title
        text description
        int start_ms
        int end_ms
    }

    BOOKMARKS {
        int id PK
        int meeting_id FK
        int segment_id FK
        text note
        datetime created_at
    }
```

---

## 2. Tables, Columns & Constraints

### `meetings`
- `id`: `INTEGER PRIMARY KEY AUTOINCREMENT`
- `title`: `VARCHAR(255) NOT NULL`
- `meeting_date`: `DATETIME NOT NULL` (stored in UTC)
- `duration_ms`: `INTEGER NOT NULL DEFAULT 0` (`CHECK (duration_ms >= 0)`)
- `media_url`: `VARCHAR(500) NULL`
- `source_type`: `VARCHAR(20) NOT NULL DEFAULT 'manual'` (`CHECK (source_type IN ('seeded', 'imported', 'manual'))`)
- `language`: `VARCHAR(64) NULL DEFAULT 'English (Global)'`
- `seed_key`: `VARCHAR(100) NULL UNIQUE` (idempotent seed identifier)
- `created_at`: `DATETIME NOT NULL`
- `updated_at`: `DATETIME NOT NULL`

### `participants`
- `id`: `INTEGER PRIMARY KEY AUTOINCREMENT`
- `meeting_id`: `INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE`
- `name`: `VARCHAR(120) NOT NULL`
- `email`: `VARCHAR(255) NULL`
- `avatar_color`: `VARCHAR(32) NULL`
- `role`: `VARCHAR(100) NULL`
- Scope: Meeting-scoped so edits or deletions in one meeting never mutate participants of another meeting.

### `transcript_segments`
- `id`: `INTEGER PRIMARY KEY AUTOINCREMENT`
- `meeting_id`: `INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE`
- `participant_id`: `INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE`
- `start_ms`: `INTEGER NOT NULL` (`CHECK (start_ms >= 0)`)
- `end_ms`: `INTEGER NOT NULL` (`CHECK (end_ms > start_ms)`)
- `sequence_number`: `INTEGER NOT NULL` (`CHECK (sequence_number >= 1)`)
- `text`: `TEXT NOT NULL`
- Table Constraints: `UNIQUE (meeting_id, sequence_number)`
- Service-layer integrity rules:
  - `participant.meeting_id == segment.meeting_id` (prevents cross-meeting speaker leakage).
  - `end_ms <= meeting.duration_ms` (or explicitly rejects segments outside meeting duration).
  - Direct participant deletion is blocked if segments still reference that participant; cascade deletion applies when deleting the parent meeting.

### `summaries`
- `id`: `INTEGER PRIMARY KEY AUTOINCREMENT`
- `meeting_id`: `INTEGER NOT NULL UNIQUE REFERENCES meetings(id) ON DELETE CASCADE`
- `overview`: `TEXT NOT NULL DEFAULT ''`
- `key_points`: `JSON NOT NULL DEFAULT '[]'` — list of `{ "text": str, "source_segment_id": int | null, "timestamp_ms": int | null }`
- `decisions`: `JSON NOT NULL DEFAULT '[]'` — list of `{ "text": str, "source_segment_id": int | null, "timestamp_ms": int | null }`
- `generation_method`: `VARCHAR(20) NOT NULL DEFAULT 'manual'` (`CHECK (generation_method IN ('seeded', 'mock', 'manual', 'LLM'))`)
- `updated_at`: `DATETIME NOT NULL`
- Service-layer validation ensures every non-null `source_segment_id` inside `key_points` or `decisions` belongs to `summary.meeting_id`.

### `action_items`
- `id`: `INTEGER PRIMARY KEY AUTOINCREMENT`
- `meeting_id`: `INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE`
- `assignee_id`: `INTEGER NULL REFERENCES participants(id) ON DELETE SET NULL`
- `source_segment_id`: `INTEGER NULL REFERENCES transcript_segments(id) ON DELETE SET NULL`
- `description`: `TEXT NOT NULL`
- `status`: `VARCHAR(20) NOT NULL DEFAULT 'pending'` (`CHECK (status IN ('pending', 'completed'))`)
- `due_date`: `DATE NULL`
- `completed_at`: `DATETIME NULL`
- `created_at`: `DATETIME NOT NULL`
- `updated_at`: `DATETIME NOT NULL`
- Service-layer validation ensures `assignee_id` and `source_segment_id` belong to `meeting_id`, and sets/clears `completed_at` on `pending <-> completed` transitions.

### `chapters`
- `id`: `INTEGER PRIMARY KEY AUTOINCREMENT`
- `meeting_id`: `INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE`
- `title`: `VARCHAR(200) NOT NULL`
- `description`: `TEXT NULL`
- `start_ms`: `INTEGER NOT NULL` (`CHECK (start_ms >= 0)`)
- `end_ms`: `INTEGER NOT NULL` (`CHECK (end_ms > start_ms)`)
- Service-layer validation checks `end_ms <= meeting.duration_ms` when `meeting.duration_ms > 0`.

### `bookmarks` (Bonus)
- `id`: `INTEGER PRIMARY KEY AUTOINCREMENT`
- `meeting_id`: `INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE`
- `segment_id`: `INTEGER NOT NULL REFERENCES transcript_segments(id) ON DELETE CASCADE`
- `note`: `TEXT NULL`
- `created_at`: `DATETIME NOT NULL`
- Table Constraint: `UNIQUE (meeting_id, segment_id)` (prevents duplicate bookmarks for the same transcript segment).
- Service-layer check ensures `segment.meeting_id == bookmark.meeting_id`.

### `transcript_segments_fts` (SQLite FTS5 Virtual Table — Bonus)
- External-content FTS5 virtual table:
  ```sql
  CREATE VIRTUAL TABLE IF NOT EXISTS transcript_segments_fts USING fts5(
      text,
      content='transcript_segments',
      content_rowid='id',
      tokenize='unicode61'
  );
  ```
- Synchronized via SQLite triggers (`AFTER INSERT`, `AFTER UPDATE`, `AFTER DELETE` on `transcript_segments`) **and** explicit service-layer rebuild/cleanup on meeting deletion (because SQLite FK `ON DELETE CASCADE` does not fire row-level `AFTER DELETE` triggers when `recursive_triggers` is off).

---

## 3. Indexes & Rationale

| Index Name | Table & Columns | Purpose / Query Served |
| :--- | :--- | :--- |
| `ix_meetings_date_id` | `meetings (meeting_date DESC, id DESC)` | Default library recency sorting (`ORDER BY meeting_date DESC, id DESC`) and date-range filtering without full-table sorts. |
| `ix_meetings_source_type` | `meetings (source_type)` | Supports `Uploads` / `My Meetings` / `source_type` filtering. |
| `ix_participants_meeting_id` | `participants (meeting_id)` | Fast eager loading of participants per meeting (prevents N+1) and `ON DELETE CASCADE`. |
| `ix_participants_name` | `participants (name)` | Accelerates participant name filtering in the Meetings Library. |
| `ix_transcript_meeting_start` | `transcript_segments (meeting_id, start_ms)` | Fetches ordered transcript segments for a meeting and supports timestamp range lookups. |
| `ix_action_items_meeting_status` | `action_items (meeting_id, status)` | Loads pending/completed action items for the Notepad and filter views. |
| `ix_chapters_meeting_start` | `chapters (meeting_id, start_ms)` | Loads chronologically ordered chapters for a meeting. |
| `ix_bookmarks_meeting_id` | `bookmarks (meeting_id)` | Loads bookmarks for a meeting quickly (while `UNIQUE(meeting_id, segment_id)` already indexes `(meeting_id, segment_id)`). |

Redundant single-column indexes that are strict prefixes of existing composite indexes (e.g., separate `ix_transcript_meeting_id` when `(meeting_id, start_ms)` exists) are intentionally omitted.

---

## 4. Data Integrity Decisions

1. **Foreign Keys Always Enforced:** SQLAlchemy `@event.listens_for(Engine, "connect")` executes `PRAGMA foreign_keys=ON;`, `PRAGMA busy_timeout=5000;`, and `PRAGMA journal_mode=WAL;` (when file-backed SQLite is used) on every connection.
2. **SQLite Cascade Order Safety:** Because SQLite's deletion order across sibling `ON DELETE CASCADE` children (`participants` and `transcript_segments`) is unspecified, `transcript_segments.participant_id` uses `ON DELETE CASCADE` at the DB level while direct participant deletion is guarded in the service layer.
3. **Timestamps & Timezones:** Media positions are integer milliseconds (`start_ms`, `end_ms`, `duration_ms`) to prevent floating-point drift; all `DATETIME` columns are stored in timezone-naive/ISO UTC consistently.
4. **Idempotent Seeding:** `seed.py` checks `seed_key` before inserting; if a `seed_key` already exists, it skips overwriting so user edits to seeded meetings remain intact. Application startup never wipes or resets the database.
