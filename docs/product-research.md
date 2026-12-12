# Product Research — Fireflies.ai Post-Meeting Workspace

## 1. Research Sources and Verification Status

This document records verified observations of the official Fireflies.ai product (`app.fireflies.ai` authenticated session, `guide.fireflies.ai`, and `fireflies.ai`), clearly distinguishing directly observed behavior and measurements from proposed implementation decisions for this clone.

### Inspected URLs

| URL | Status | What Was Observed |
| :--- | :--- | :--- |
| `https://app.fireflies.ai/` (Authenticated) | HTTP 200 | Live workspace shell: `56px` left icon rail, `240px` Home secondary sidebar, `56px` top navbar, profile dropdown popover, `Capture v` menu, `Add to live meeting` modal, Global Search `Ctrl+K` modal. |
| `https://app.fireflies.ai/notebook/mine-shared` (Authenticated) | HTTP 200 | Live Meetings Library 4-column layout (`56px` rail + `250px` channels sidebar + `~724px` list + `~410px` AskFred), `Hosted | Shared` segmented tabs, 2-pane `Filters` popover, inline `Search meetings`, empty states (0 meetings in account), responsive breakpoints (`1440×900`, `1024×768`, `768×900`). |
| `https://app.fireflies.ai/upload` & `/notebook/uploads` (Authenticated) | HTTP 200 | Upload dropzone UI, supported file formats, and empty uploads state. |
| `https://app.fireflies.ai/integrations` (Authenticated) | HTTP 200 | `Discover | Connected` underline tabs, featured carousel, category filter chips + `More` dropdown, `Search` box, 3-column card grid (`267.9×160px`, `COMING SOON` badges). |
| `https://app.fireflies.ai/settings/*` (Authenticated) | HTTP 200 | `249.3px` dedicated Settings sidebar (`Personal | Team` tabs, `<- Go back`), `612.5px` centered card column (`Recording & Privacy`, `Language & Appearance`, `AI Settings`). |
| `https://app.fireflies.ai/login` | HTTP 200 | Dark charcoal login wall (`#151618`-class), Fireflies `F` mark, Google/Microsoft/Apple/SSO buttons, compliance strip. |
| `https://guide.fireflies.ai/articles/4827382971-learn-about-fireflies-notebook` | HTTP 200 | Populated meeting list screenshots: date-grouped rows, rounded-square colored avatars, capture source icon badges, hover `...` menu (`Share`, `Copy Link`, `Download`, `Move to Channel`, `Rename`, `Delete`), `Details >` drawer, bulk selection. |
| `https://guide.fireflies.ai/articles/6653885315-learn-about-the-fireflies-notepad` | HTTP 200 | Populated Fireflies Notepad two-panel workspace: breadcrumb header + `⋯` menu, collapsible `~44px` left tool rail, `Overview`/`Notes`/topic pills/`Action Items`, `Transcript | AskFred` tabs, `Find or Replace` bar, inline edit pencil, bottom audio player bar. |
| `https://guide.fireflies.ai/articles/2014980251-how-to-search-within-meeting-transcripts` | HTTP 200 | Expanded Smart Search (`AI FILTERS`, `SENTIMENTS`, `SPEAKER TALKTIME`), transcript search match counter (`1/6`, up/down chevrons, inline highlight). |
| `https://guide.fireflies.ai/articles/1523960254-learn-about-the-bookmarks-feature-in-fireflies` | HTTP 200 | Bookmarks left drawer (`All Bookmarks` filter, `By me` checkbox, left-accented bookmark cards, copy/delete) & 4 bottom-right player markers (`Important`, `Action Items`, `Positive`, `Concern`). |
| `https://fireflies.ai/` & `https://guide.fireflies.ai/` | HTTP 200 | Brand typography (`Inter`), pink-magenta/purple `F` logo mark, violet/purple primary CTA buttons. |

> **Scope Note on Empty Live Account:** Because the inspected authenticated account contained 0 meetings, populated meeting rows, the `...` row context menu, `Details >` drawer, and the Fireflies Notepad detail view (`/view/...`) were verified from the official product screenshots in `guide.fireflies.ai`, while all surrounding workspace chrome, dimensions, CSS rules, Meetings Library filters, Upload UI, Global Search modal, Integrations, Settings, and responsive behavior were measured directly in `app.fireflies.ai`.

---

## 2. Verified Product Behavior & Measurements

### 2.1 Main Workspace Navigation & Top Bar (`app.fireflies.ai`)
- **Primary Left Icon Rail:**
  - Width: **`56px`**, `#ffffff` background, `1px` right hairline border (`#e5e7eb`).
  - Top trigger: `20×20px` rounded-square purple profile/workspace badge (`"A"`) inside a `40×32px` hit target. Clicking opens a two-column profile popover (user name/email, plan/quota summary, `Settings`, `Theme BETA: Light`, `Logout`, plus app download links).
  - Primary nav icons (`40×32px` rounded buttons, `34px` vertical pitch; active item receives soft neutral/lavender pill): `Home`, `Meetings`, `Scheduler`, `AI Skills`, divider, `Analytics`, `Voice Agents`, divider, `Upgrade`.
  - Bottom footer icons (`~40×32px`): `Create Team`, `Get desktop app`, `Integrations`, `Settings`.
- **Top Header Bar:**
  - Height: **`56px`**, `#ffffff` background, `1px` bottom hairline border (`#e5e7eb`).
  - Left: Section title (`Meetings`, `Uploads`, `Integrations`, etc.).
  - Right controls (`32px` height): Search icon button (`Tooltip: "Search Ctrl + K"`), status/quota pill, notification bell with badge, and solid brand-purple **`Capture v`** split/dropdown button (`110×32px`).
  - `Capture v` menu options: `Add to live meeting`, `Schedule new meeting`, `Upload audio or video`, `Start recording`.

### 2.2 Meetings Library (`app.fireflies.ai/notebook/mine-shared` & `guide.fireflies.ai`)
- **4-Column Desktop Layout (`1440×900`):**
  1. **Primary Icon Rail:** `56px`.
  2. **Channels Sidebar:** `250px` wide (`Search channels` input `206.5×27px` in header band; `# My Meetings` active lavender tint `#f5f3ff`, `All Meetings`, `Voice Agent Meetings`, `Uploads` with green `NEW` badge; `All channels` + `+ Channel` below).
  3. **Meetings List Column:** Fluid middle column (`~724px` at `1440px`):
     - Toolbar (`32px` height): Segmented `Hosted | Shared` tablist (on `My Meetings`), `Filters` button (`81.7×32px`, opens two-pane popover with categories `Hosted by`, `Participants`, `Date Range`, `Duration`, `Captured From`, `Privacy` + `Clear All Filters`), and right-aligned `32×32px` search button expanding an inline `206.5×32px` `"Search meetings"` input.
     - Populated list behavior (from `guide.fireflies.ai`): Date-grouped headers (`Tue, Jul 28`, `Thu, May 21`) with group checkboxes and `Select All`; compact meeting rows with rounded-square colored initial avatar, title + capture-method badge icon, single-line metadata (`Date · Time · Duration · Host`), channel tag pill, and hover-revealed `...` context menu (`Share`, `Copy Link`, `Download`, `Move to Channel`, `Rename`, `Delete`) + `Details >` outlined button.
     - Empty state (observed in `app.fireflies.ai`): Centered illustration/icon, clear message (`"Looks like you haven't recorded a meeting yet"` / `"No meetings shared with you yet"`), and primary CTA (`+ Capture`).
  4. **Right Ask Fred Panel:** `~410px` at `1440×900`; **collapses automatically at `768×900`** while keeping the `56px` rail + `250px` channels sidebar + `462px` meetings list visible.

### 2.3 Fireflies Notepad / Meeting Detail (`guide.fireflies.ai` Verified)
- **Top Header Bar:** Back/menu icon, breadcrumb (`# My Meetings / [Meeting Title]`), `⋯` dropdown (`Share`, `Copy Link`, `Regenerate notes`, `Rename`, `Update Language`, `Meeting info`, `Download`), right actions (`Soundbite`, purple `Share` button, export/integrations icon, close `X`).
- **Collapsible Left Utility Rail (`~44px`):** Icons for `Smart Search`, `Search`, `Index`, `Soundbites`, `Comments`, `Bookmarks`; clicking expands a docked left drawer (`~260–280px`) with `<<` collapse button.
- **Two Independently Scrolling Panels:**
  - **Left Panel (`Notes | Video`):** `H1` meeting title, host avatar + date/time + language (`English (Global)`), `General Summary` selector, `✨ Customize`, `+ AI Apps`, `Copy`, topic keyword pills, `Overview`, `Notes` / `Key Points`, `Decisions`, `Chapters`, and `Action Items`.
  - **Right Panel (`Transcript | AskFred`):** Edit pencil icon + Expand fullscreen icon, `Find or Replace` search bar with match counter (`1/6`), up/down chevrons, clear `X`. Segments display rounded-square colored initial avatar, speaker name, blue clickable timestamp (`00:05`, `02:22`), dialogue text, search highlights, and a floating `Sync with audio` pill when scrolled away.
- **Persistent Bottom Media Player Bar (`~64px`):**
  - Left: `00:00 / 28:46` (`tabular-nums`).
  - Center: Speed pill (`1x`), rewind `15s`, solid purple circular Play/Pause button, forward `15s`, seek scrubber, download icon.
  - Right: 4 quick timestamp markers (`Important`, `Action Item`, `Positive`, `Concern`) + layout controls.

### 2.4 Global Search, Upload, Integrations & Settings (`app.fireflies.ai` Verified)
- **Global Search (`Ctrl+K`):** Centered `620px`-wide floating modal at `y: 180` over a dimmed backdrop, `56px`-tall input (`"Search by title or keyword.."`), right `×` button.
- **Upload (`/upload`):** Centered dashed dropzone (`"Upload a file to generate a transcript"`), supported audio/video formats note, purple `Browse Files` button.
- **Integrations (`/integrations`):** Centered `Discover | Connected` underline tabs (`48.7px` tall), hero carousel, category filter chips + `More` dropdown, `Search` input, 3-column grid of `267.9×160px` white bordered cards (`COMING SOON` badges).
- **Settings (`/settings/*`):** `249.3px` dedicated Settings sidebar (`<- Go back`, `Personal | Team` segmented control, grouped nav items), `612.5px` centered card column (`Theme BETA: Light | Dark | System`, `Recording & Privacy`, `AI Settings`).

---

## 3. Verified Fireflies Behavior vs. Proposed Implementation Decisions

| Area | Verified Fireflies.ai Behavior | Proposed Implementation Decision (This Project) |
| :--- | :--- | :--- |
| **Primary Navigation** | `56px` white icon rail (`Home`, `Meetings`, `Scheduler`, `AI Skills`, `Analytics`, `Voice Agents`, bottom `Integrations`, `Settings`, top workspace avatar popover). | Match the exact `56px` rail and icons; route `Meetings`, `Search`, `Integrations`, and `Settings` to real views, and label out-of-scope items (`Home`/`AskFred`, `Scheduler`, `AI Skills`, `Analytics`, `Voice Agents`) clearly as `Coming Soon` placeholders or lightweight workspace entry points. |
| **Meetings Library** | `250px` channels sidebar (`# My Meetings`, `All Meetings`, `Voice Agent Meetings`, `Uploads`) + `Hosted | Shared` tabs + 2-pane `Filters` popover + inline search + date-grouped rows. | Implement the `56px` rail + `250px` channels sidebar (`All Meetings`, `My Meetings`, `Uploads`), `Filters` popover/bar (participant, date range, source, sort synced to URL), inline debounced search, date-grouped rows, hover `...` menu, and `Details >` quick drawer. |
| **Upload / Import** | `Capture v` -> `Upload audio or video` opens dropzone for media files (speech-to-text out of scope). | Clicking `Capture / Import` opens a Fireflies-styled modal supporting **pasting transcripts** or **uploading `.txt` / `.json` transcript files** with parse preview and atomic SQLite import. |
| **Fireflies Notepad** | Collapsible `~44px` utility rail + Split `Summary/Notes` (left) & `Transcript` (right) + `64px` bottom media player bar. | Implement split two-panel Notepad with independently scrolling panes, collapsible left utility rail (`Index / Chapters`, `Bookmarks`, `Meeting Info`), expandable panels, and persistent `64px` bottom player bar. |
| **Playback Modes** | Real meeting audio/video player with speed, `-15s`/`+15s`, scrubber, `Sync with audio`. | Single `PlaybackContext` clock supporting real HTML5 `<audio>` for the flagship seeded meeting and clearly labeled `Simulated Playback` for meetings without audio. |
| **Global Search** | `620px`-wide `Ctrl+K` modal over dimmed backdrop (`"Search by title or keyword.."`). | `620px` `Ctrl+K` / `Cmd+K` dialog + `/search` route backed by SQLite FTS5 (`BM25` + safe `LIKE` fallback), jumping straight to `/meetings/{id}?t={ms}`. |
| **Integrations & Settings** | `/integrations` (`Discover | Connected`, 3-col grid with `COMING SOON` badges); `/settings` (`249px` sidebar, `612px` card column). | Implement authentic `/integrations` and `/settings` pages matching these exact layouts with clear `Demo Workspace` / `Coming Soon` indicators (no fake OAuth/CRM sync). |

---

## 4. Verified & Proposed Design Tokens

### Typography (Verified in `app.fireflies.ai` & `guide.fireflies.ai`)
- **Font Family:** `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (monospace `ui-monospace` for timestamps & `Ctrl+K` badges).
- **Base Body:** `14px`, line-height `1.428571429` (`20px`), `box-sizing: border-box`.
- **Hierarchy (Proposed to match screenshots):**
  - Meeting `H1` / Page Heading: `20px`, weight `600`, tracking `-0.015em`.
  - Section Headings (`Overview`, `Action Items`, `Chapters`): `14px`, weight `600`.
  - Transcript & Card Body: `14px`, weight `400`, line-height `1.55`.
  - Metadata & Timestamps: `12px`, weight `500`, `tabular-nums`.

### Color Palette (Verified Stylesheet Tokens + Screenshot Match)
- **Surfaces:** `#FFFFFF` (primary panels/cards/rail), `#FAFAFA` (subtle secondary surfaces), `#F5F3FF` (active channel / active transcript segment lavender tint), `#FDF2F8` (subtle promo/accent tint).
- **Borders:** `#E5E7EB` (`1px` hairline dividers and card borders).
- **Text:** `#151618` / `#1F2937` (primary headings), `#344054` (body), `#667085` (secondary metadata), `#98A2B3` (muted placeholders/icons).
- **Brand Purple Accents:** `#7C3AED` / `#6B4EFF` (primary CTA `Capture`, Play button, active underlines) and `#A855F7` (verified in stylesheet tokens).
- **Clickable Timestamps:** `#4F46E5` (indigo/blue link).
- **Search Highlights:** `#FEF08A` (matches) / `#FDE047` (active match).
- **Transitions (Verified):** `--transition-duration: 0.3s`, `--transition-duration-short: 0.15s`.

### Layout Dimensions
- Primary Left Icon Rail: `56px`
- Top Header Bar: `56px`
- Meetings Channels Sidebar: `250px`
- Settings Sidebar: `249px` (approx `250px`); Settings Card Column: `612px` max-width
- Global Search Dialog: `620px` width, positioned near `top: 18vh`
- Notepad Collapsible Utility Rail: `44px` collapsed / `272px` expanded drawer
- Bottom Media Player Bar: `64px` height
- Border Radii: `6px` (buttons/inputs/avatars), `8px` (cards/popovers), `9999px` (pills/badges).
