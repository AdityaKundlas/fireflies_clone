"""Realistic seeded meeting fixtures for a modern B2B SaaS engineering & product workspace."""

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
                "text": "Good morning everyone. Today's goal is locking the Q4 release scope for Checkout v2 and webhook reliability before Friday's code freeze.",
            },
            {
                "sequence_number": 2,
                "speaker": "Rahul Verma",
                "start_ms": 7500,
                "end_ms": 15500,
                "text": "On the backend, the ledger idempotency constraints and migration scripts are ready. Double-click retries won't create duplicate invoices anymore.",
            },
            {
                "sequence_number": 3,
                "speaker": "Priya Nair",
                "start_ms": 15500,
                "end_ms": 23500,
                "text": "That unblocks the checkout UI cleanly. Applying promo codes now updates the order summary optimistically without resetting entered card details.",
            },
            {
                "sequence_number": 4,
                "speaker": "Aditya Kundlas",
                "start_ms": 23500,
                "end_ms": 31000,
                "text": "Good. For outbound webhooks, let's verify the HMAC signature before parsing the payload and cap exponential retries at 24 hours.",
            },
            {
                "sequence_number": 5,
                "speaker": "Rahul Verma",
                "start_ms": 31000,
                "end_ms": 39000,
                "text": "Agreed. After five failed attempts, events route to the dead-letter queue and surface exact HTTP status codes in the merchant portal.",
            },
            {
                "sequence_number": 6,
                "speaker": "Sneha Kapoor",
                "start_ms": 39000,
                "end_ms": 47000,
                "text": "I updated the mobile express-checkout sheet so tax breakdowns stay visible above the fold and decline messages explain what to fix.",
            },
            {
                "sequence_number": 7,
                "speaker": "Priya Nair",
                "start_ms": 47000,
                "end_ms": 55500,
                "text": "Apple Pay and saved cards now share one validation pipeline, so expired cards always surface inline guidance instead of a generic error banner.",
            },
            {
                "sequence_number": 8,
                "speaker": "Aditya Kundlas",
                "start_ms": 55500,
                "end_ms": 63500,
                "text": "Have we benchmarked staging under peak traffic yet, especially with 3D Secure challenge redirects?",
            },
            {
                "sequence_number": 9,
                "speaker": "Rahul Verma",
                "start_ms": 63500,
                "end_ms": 71000,
                "text": "Yes, synthetic load tests at 300 concurrent checkouts held p99 latency under 180 milliseconds once connection pool warmups ran.",
            },
            {
                "sequence_number": 10,
                "speaker": "Sneha Kapoor",
                "start_ms": 71000,
                "end_ms": 78500,
                "text": "I'll hand off the finalized mobile error-state specs in Figma by four o'clock today so nothing blocks QA.",
            },
            {
                "sequence_number": 11,
                "speaker": "Priya Nair",
                "start_ms": 78500,
                "end_ms": 85000,
                "text": "I'll finish the 3D Secure fallback smoke tests tomorrow and roll Checkout v2 out behind a 10 percent feature flag.",
            },
            {
                "sequence_number": 12,
                "speaker": "Aditya Kundlas",
                "start_ms": 85000,
                "end_ms": 90000,
                "text": "Great alignment team. Rahul, publish the dead-letter alerts by Wednesday, and we'll review canary metrics Friday morning.",
            },
        ],
        "summary": {
            "overview": (
                "The engineering and design team finalized Q4 release scope for Checkout v2 and webhook "
                "delivery ahead of Friday's code freeze, locking ledger idempotency guards, unified express "
                "payment validation, 180ms p99 load targets, and a 10% canary rollout plan."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Ledger idempotency constraints prevent duplicate invoice creation during payment retry storms.",
                    "source_sequence": 2,
                    "timestamp_ms": 7500,
                },
                {
                    "text": "Outbound webhooks validate HMAC signatures prior to parsing and route 5-time failures to a merchant-visible dead-letter queue.",
                    "source_sequence": 5,
                    "timestamp_ms": 31000,
                },
                {
                    "text": "Apple Pay and saved cards share a unified validation pipeline with clearer inline mobile error states.",
                    "source_sequence": 7,
                    "timestamp_ms": 47000,
                },
                {
                    "text": "Staging benchmarks stayed under 180ms p99 at 300 concurrent checkouts after connection pool warmups.",
                    "source_sequence": 9,
                    "timestamp_ms": 63500,
                },
            ],
            "decisions": [
                {
                    "text": "Verify webhook HMAC signatures before JSON payload parsing and cap retries at 24 hours.",
                    "source_sequence": 4,
                    "timestamp_ms": 23500,
                },
                {
                    "text": "Share one validation path across Apple Pay and saved cards for consistent decline guidance.",
                    "source_sequence": 7,
                    "timestamp_ms": 47000,
                },
                {
                    "text": "Roll out Checkout v2 behind a 10% feature flag after 3DS fallback smoke tests.",
                    "source_sequence": 11,
                    "timestamp_ms": 78500,
                },
            ],
        },
        "chapters": [
            {
                "title": "Q4 Scope & Checkout v2 Readiness",
                "description": "Idempotency keys, promo-code optimistic updates, and release freeze goals.",
                "start_ms": 0,
                "end_ms": 23500,
            },
            {
                "title": "Webhook Security & Dead-Letter Queues",
                "description": "Signature checks before parsing, 24h retry caps, and merchant alerts.",
                "start_ms": 23500,
                "end_ms": 39000,
            },
            {
                "title": "Mobile Express Checkout & Validation",
                "description": "Shared Apple Pay and saved-card validation plus above-the-fold tax totals.",
                "start_ms": 39000,
                "end_ms": 55500,
            },
            {
                "title": "Load Benchmarks & Canary Rollout",
                "description": "300-checkout staging benchmarks and Friday canary monitoring schedule.",
                "start_ms": 55500,
                "end_ms": 90000,
            },
        ],
        "action_items": [
            {
                "description": "Add composite idempotency constraint to ledger invoice charge handler",
                "assignee": "Rahul Verma",
                "source_sequence": 2,
                "status": "completed",
                "due_date": date(2026, 12, 11),
                "completed_at": datetime(2026, 12, 11, 17, 20, 0),
            },
            {
                "description": "Publish dead-letter webhook failure metrics and alerts by Wednesday",
                "assignee": "Rahul Verma",
                "source_sequence": 12,
                "status": "pending",
                "due_date": date(2026, 12, 16),
                "completed_at": None,
            },
            {
                "description": "Complete 3DS fallback smoke tests and launch 10% Checkout v2 canary flag",
                "assignee": "Priya Nair",
                "source_sequence": 11,
                "status": "pending",
                "due_date": date(2026, 12, 14),
                "completed_at": None,
            },
            {
                "description": "Deliver finalized mobile express-checkout error specs in Figma",
                "assignee": "Sneha Kapoor",
                "source_sequence": 10,
                "status": "pending",
                "due_date": date(2026, 12, 13),
                "completed_at": None,
            },
        ],
        "bookmarks": [
            {
                "source_sequence": 4,
                "note": "Security gate: verify HMAC signature prior to JSON payload parse.",
            },
            {
                "source_sequence": 7,
                "note": "Unified validation path across Apple Pay and saved cards.",
            },
            {
                "source_sequence": 9,
                "note": "Staging benchmark: <180ms p99 at 300 concurrent checkouts.",
            },
        ],
    },
    {
        "seed_key": "seed-roadmap-review-h1",
        "title": "Product Roadmap Review — H1 Priorities",
        "meeting_date": datetime(2026, 12, 11, 14, 0, 0),
        "duration_ms": 95000,
        "media_url": None,
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Aditya Kundlas",
                "email": "aditya@arcfront.dev",
                "avatar_color": "#6B4EFF",
                "role": "VP Engineering",
            },
            {
                "name": "Meera Iyer",
                "email": "meera@arcfront.dev",
                "avatar_color": "#EC4899",
                "role": "Product Manager",
            },
            {
                "name": "Karan Mehta",
                "email": "karan@arcfront.dev",
                "avatar_color": "#8B5CF6",
                "role": "Solutions Architect",
            },
            {
                "name": "Sneha Kapoor",
                "email": "sneha@arcfront.dev",
                "avatar_color": "#F59E0B",
                "role": "Design Lead",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Meera Iyer",
                "start_ms": 0,
                "end_ms": 11000,
                "text": "Thanks for joining. We reviewed 28 enterprise win-loss notes from Q4 to lock our top three product bets for H1.",
            },
            {
                "sequence_number": 2,
                "speaker": "Karan Mehta",
                "start_ms": 11000,
                "end_ms": 23000,
                "text": "The biggest deal blocker in mid-market accounts is usage-based metering. Teams want real-time seat and API call alerts before overages hit.",
            },
            {
                "sequence_number": 3,
                "speaker": "Aditya Kundlas",
                "start_ms": 23000,
                "end_ms": 34000,
                "text": "We already aggregate hourly usage events in the billing pipeline. Exposing a threshold webhook and customer dashboard takes roughly three weeks.",
            },
            {
                "sequence_number": 4,
                "speaker": "Sneha Kapoor",
                "start_ms": 34000,
                "end_ms": 45000,
                "text": "Self-serve sandbox onboarding came up just as often. New developer accounts currently wait on manual support approvals for test API keys.",
            },
            {
                "sequence_number": 5,
                "speaker": "Meera Iyer",
                "start_ms": 45000,
                "end_ms": 57000,
                "text": "Agreed. Making instant sandbox provisioning our January priority should cut time-to-first-transaction from three days down to under ten minutes.",
            },
            {
                "sequence_number": 6,
                "speaker": "Karan Mehta",
                "start_ms": 57000,
                "end_ms": 70000,
                "text": "What about multi-currency settlement for European subsidiaries? Three prospects asked whether they can settle invoices in euros without separate merchant accounts.",
            },
            {
                "sequence_number": 7,
                "speaker": "Aditya Kundlas",
                "start_ms": 70000,
                "end_ms": 83000,
                "text": "Multi-currency ledger accounting requires tax and FX audit trails, so that fits Q2 better once metering and instant sandboxes ship.",
            },
            {
                "sequence_number": 8,
                "speaker": "Meera Iyer",
                "start_ms": 83000,
                "end_ms": 95000,
                "text": "Perfect. Let's sequence instant sandbox keys in January, usage-metering alerts in February, and open the EUR settlement design doc in March.",
            },
        ],
        "summary": {
            "overview": (
                "Product and engineering leadership reviewed 28 Q4 enterprise win-loss notes and agreed on H1 "
                "sequencing: self-serve sandbox key provisioning in January, usage-metering threshold alerts in "
                "February, and multi-currency EUR settlement scoping in March."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Mid-market prospects need proactive usage-metering alerts before hitting plan overages.",
                    "source_sequence": 2,
                    "timestamp_ms": 11000,
                },
                {
                    "text": "Instant sandbox API key provisioning targets cutting time-to-first-transaction from 3 days to under 10 minutes.",
                    "source_sequence": 5,
                    "timestamp_ms": 45000,
                },
                {
                    "text": "EUR multi-currency settlement depends on FX audit trails and fits Q2 sequencing.",
                    "source_sequence": 7,
                    "timestamp_ms": 70000,
                },
            ],
            "decisions": [
                {
                    "text": "Prioritize self-serve sandbox provisioning in January ahead of usage-metering alerts in February.",
                    "source_sequence": 8,
                    "timestamp_ms": 83000,
                },
                {
                    "text": "Defer multi-currency EUR settlement implementation to Q2 after the March design review.",
                    "source_sequence": 7,
                    "timestamp_ms": 70000,
                },
            ],
        },
        "chapters": [
            {
                "title": "Q4 Win-Loss Synthesis & Metering Demand",
                "description": "Customer feedback on real-time usage alerts and sandbox friction.",
                "start_ms": 0,
                "end_ms": 45000,
            },
            {
                "title": "H1 Feature Sequencing & Multi-Currency Scope",
                "description": "January-to-March roadmap trade-offs and EUR settlement timing.",
                "start_ms": 45000,
                "end_ms": 95000,
            },
        ],
        "action_items": [
            {
                "description": "Publish H1 PRD for self-serve sandbox provisioning and key rotation",
                "assignee": "Meera Iyer",
                "source_sequence": 5,
                "status": "pending",
                "due_date": date(2026, 12, 18),
                "completed_at": None,
            },
            {
                "description": "Share EUR settlement regulatory checklist from European prospects",
                "assignee": "Karan Mehta",
                "source_sequence": 6,
                "status": "completed",
                "due_date": date(2026, 12, 11),
                "completed_at": datetime(2026, 12, 11, 18, 0, 0),
            },
            {
                "description": "Draft usage-metering threshold webhook schema for engineering review",
                "assignee": "Aditya Kundlas",
                "source_sequence": 3,
                "status": "pending",
                "due_date": date(2026, 12, 22),
                "completed_at": None,
            },
        ],
        "bookmarks": [
            {
                "source_sequence": 5,
                "note": "Key onboarding metric target: under 10 minutes to first sandbox transaction.",
            },
            {
                "source_sequence": 8,
                "note": "Locked H1 order: Sandboxes (Jan) -> Metering (Feb) -> EUR Design (Mar).",
            },
        ],
    },
    {
        "seed_key": "seed-api-architecture-sqlite",
        "title": "API Architecture Discussion — Rate Limiting & Replicas",
        "meeting_date": datetime(2026, 12, 10, 11, 0, 0),
        "duration_ms": 92000,
        "media_url": None,
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Rahul Verma",
                "email": "rahul@arcfront.dev",
                "avatar_color": "#0EA5E9",
                "role": "Staff Backend Engineer",
            },
            {
                "name": "Aditya Kundlas",
                "email": "aditya@arcfront.dev",
                "avatar_color": "#6B4EFF",
                "role": "Engineering Lead",
            },
            {
                "name": "Vikram Joshi",
                "email": "vikram@arcfront.dev",
                "avatar_color": "#14B8A6",
                "role": "Principal Infrastructure Engineer",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Rahul Verma",
                "start_ms": 0,
                "end_ms": 11000,
                "text": "Let's walk through the API gateway changes. Right now our fixed-window rate limiter lets enterprise batch jobs burst past capacity at minute boundaries.",
            },
            {
                "sequence_number": 2,
                "speaker": "Vikram Joshi",
                "start_ms": 11000,
                "end_ms": 23000,
                "text": "Switching to per-tenant token buckets at the edge solves the boundary spike and lets us return accurate Retry-After headers.",
            },
            {
                "sequence_number": 3,
                "speaker": "Aditya Kundlas",
                "start_ms": 23000,
                "end_ms": 34000,
                "text": "Make sure webhook callbacks and health endpoints bypass tenant write limits so legitimate retries never get throttled during recovery.",
            },
            {
                "sequence_number": 4,
                "speaker": "Rahul Verma",
                "start_ms": 34000,
                "end_ms": 47000,
                "text": "Good call. We'll separate read, write, and internal callback buckets. Second topic is reporting queries slowing down transactional writes at month-end.",
            },
            {
                "sequence_number": 5,
                "speaker": "Vikram Joshi",
                "start_ms": 47000,
                "end_ms": 60000,
                "text": "Routing invoice exports and analytics queries to our regional read replica drops primary CPU by roughly 40 percent during close-of-month.",
            },
            {
                "sequence_number": 6,
                "speaker": "Aditya Kundlas",
                "start_ms": 60000,
                "end_ms": 74000,
                "text": "Let's monitor replication lag explicitly. If lag exceeds 500 milliseconds, read-after-write flows like newly created invoices should fall back to primary.",
            },
            {
                "sequence_number": 7,
                "speaker": "Rahul Verma",
                "start_ms": 74000,
                "end_ms": 92000,
                "text": "I'll tag read-your-own-writes endpoints with primary affinity in middleware and roll out token-bucket rate headers in shadow mode first.",
            },
        ],
        "summary": {
            "overview": (
                "Backend and infrastructure engineers agreed to replace fixed-window rate limits with per-tenant "
                "edge token buckets (exempting internal callbacks) and offload heavy month-end reporting queries "
                "to regional read replicas with a 500ms replication-lag primary fallback."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Fixed-window rate limits caused minute-boundary burst spikes during enterprise batch imports.",
                    "source_sequence": 1,
                    "timestamp_ms": 0,
                },
                {
                    "text": "Routing reporting and CSV exports to read replicas lowers primary database CPU by ~40% at month-end.",
                    "source_sequence": 5,
                    "timestamp_ms": 47000,
                },
                {
                    "text": "Queries fall back to the primary node whenever replica lag crosses 500ms.",
                    "source_sequence": 6,
                    "timestamp_ms": 60000,
                },
            ],
            "decisions": [
                {
                    "text": "Roll out per-tenant token-bucket rate headers in shadow mode before enforcing 429 blocks.",
                    "source_sequence": 7,
                    "timestamp_ms": 74000,
                },
                {
                    "text": "Keep read-after-write invoice flows pinned to primary affinity.",
                    "source_sequence": 6,
                    "timestamp_ms": 60000,
                },
            ],
        },
        "chapters": [
            {
                "title": "Per-Tenant Token Bucket Rate Limits",
                "description": "Eliminating boundary bursts and exempting health/webhook traffic.",
                "start_ms": 0,
                "end_ms": 47000,
            },
            {
                "title": "Read-Replica Routing & Lag Guardrails",
                "description": "Offloading month-end reports while protecting read-after-write consistency.",
                "start_ms": 47000,
                "end_ms": 92000,
            },
        ],
        "action_items": [
            {
                "description": "Deploy edge token-bucket rate limiter in shadow-logging mode",
                "assignee": "Vikram Joshi",
                "source_sequence": 2,
                "status": "pending",
                "due_date": date(2026, 12, 16),
                "completed_at": None,
            },
            {
                "description": "Implement primary-affinity middleware for read-after-write invoice endpoints",
                "assignee": "Rahul Verma",
                "source_sequence": 7,
                "status": "pending",
                "due_date": date(2026, 12, 18),
                "completed_at": None,
            },
        ],
        "bookmarks": [
            {
                "source_sequence": 6,
                "note": "Consistency rule: fallback to primary when replication lag > 500ms.",
            },
        ],
    },
    {
        "seed_key": "seed-incident-retro-cache",
        "title": "Production Incident Retrospective — Cache Stampede",
        "meeting_date": datetime(2026, 12, 8, 16, 30, 0),
        "duration_ms": 96000,
        "media_url": None,
        "source_type": "seeded",
        "language": "English (Global)",
        "participants": [
            {
                "name": "Vikram Joshi",
                "email": "vikram@arcfront.dev",
                "avatar_color": "#14B8A6",
                "role": "On-Call SRE",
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
                "role": "Incident Commander",
            },
            {
                "name": "Meera Iyer",
                "email": "meera@arcfront.dev",
                "avatar_color": "#EC4899",
                "role": "Product Manager",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Vikram Joshi",
                "start_ms": 0,
                "end_ms": 13000,
                "text": "To recap Tuesday's SEV-2: at 14:02 UTC, US-East gateway 502 errors spiked for 14 minutes during a batch enterprise contract renewal run.",
            },
            {
                "sequence_number": 2,
                "speaker": "Rahul Verma",
                "start_ms": 13000,
                "end_ms": 26000,
                "text": "The root cause was a cache stampede on plan-pricing lookups. Five hundred keys shared an exact 15-minute TTL and expired simultaneously.",
            },
            {
                "sequence_number": 3,
                "speaker": "Aditya Kundlas",
                "start_ms": 26000,
                "end_ms": 39000,
                "text": "Every worker missed the cache at the same millisecond and queried the database without request coalescing, exhausting connection pools.",
            },
            {
                "sequence_number": 4,
                "speaker": "Vikram Joshi",
                "start_ms": 39000,
                "end_ms": 53000,
                "text": "Mitigation took 14 minutes because emergency TTL jitter required a config deploy, and stale-if-error serving wasn't enabled for pricing.",
            },
            {
                "sequence_number": 5,
                "speaker": "Meera Iyer",
                "start_ms": 53000,
                "end_ms": 67000,
                "text": "From the customer side, support received twelve tickets before our status page updated at 14:11. We need faster initial incident notices.",
            },
            {
                "sequence_number": 6,
                "speaker": "Rahul Verma",
                "start_ms": 67000,
                "end_ms": 82000,
                "text": "We've already shipped 20 percent TTL jitter in hotfix 418. Next up is singleflight request coalescing and a five-minute stale-if-error window.",
            },
            {
                "sequence_number": 7,
                "speaker": "Aditya Kundlas",
                "start_ms": 82000,
                "end_ms": 96000,
                "text": "Let's also wire the 502 threshold pager alert directly to a status-page draft trigger so communications go out within five minutes.",
            },
        ],
        "summary": {
            "overview": (
                "Blameless postmortem for Tuesday's 14-minute US-East 502 spike caused by synchronized TTL "
                "expiration on plan-pricing cache keys. Hotfix 418 added TTL jitter; follow-ups cover singleflight "
                "coalescing, stale-if-error fallback, and a 5-minute status-page alert SLA."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "500 plan-pricing cache keys expired simultaneously at 14:02 UTC, overwhelming database connection pools.",
                    "source_sequence": 2,
                    "timestamp_ms": 13000,
                },
                {
                    "text": "Support received 12 customer tickets during the 9-minute gap before the status page posted.",
                    "source_sequence": 5,
                    "timestamp_ms": 53000,
                },
                {
                    "text": "Hotfix 418 introduced 20% TTL jitter; singleflight coalescing and stale-if-error are scheduled next.",
                    "source_sequence": 6,
                    "timestamp_ms": 67000,
                },
            ],
            "decisions": [
                {
                    "text": "Add singleflight deduplication and 5-minute stale-if-error serving on all config cache reads.",
                    "source_sequence": 6,
                    "timestamp_ms": 67000,
                },
                {
                    "text": "Commit to a 5-minute status-page update SLA triggered directly from 502 pager alerts.",
                    "source_sequence": 7,
                    "timestamp_ms": 82000,
                },
            ],
        },
        "chapters": [
            {
                "title": "Incident Timeline & Stampede Root Cause",
                "description": "14:02 UTC 502 spike, pool saturation, and synchronized 15-minute TTLs.",
                "start_ms": 0,
                "end_ms": 53000,
            },
            {
                "title": "Customer Comms & Corrective Safeguards",
                "description": "Singleflight coalescing, stale-if-error policy, and 5-minute status SLA.",
                "start_ms": 53000,
                "end_ms": 96000,
            },
        ],
        "action_items": [
            {
                "description": "Ship hotfix 418 adding 20% random TTL jitter on pricing cache entries",
                "assignee": "Rahul Verma",
                "source_sequence": 6,
                "status": "completed",
                "due_date": date(2026, 12, 8),
                "completed_at": datetime(2026, 12, 8, 15, 45, 0),
            },
            {
                "description": "Implement singleflight coalescing and stale-if-error wrapper for plan cache",
                "assignee": "Rahul Verma",
                "source_sequence": 6,
                "status": "pending",
                "due_date": date(2026, 12, 15),
                "completed_at": None,
            },
            {
                "description": "Configure automated 502 alert hook to pre-populate status page drafts",
                "assignee": "Vikram Joshi",
                "source_sequence": 7,
                "status": "pending",
                "due_date": date(2026, 12, 17),
                "completed_at": None,
            },
        ],
        "bookmarks": [
            {
                "source_sequence": 2,
                "note": "Root cause: 500 pricing keys shared an unjittered 15-minute TTL.",
            },
        ],
    },
    {
        "seed_key": "seed-customer-onboarding-feedback",
        "title": "Customer Onboarding Feedback — Meridian Logistics Pilot",
        "meeting_date": datetime(2026, 12, 6, 15, 0, 0),
        "duration_ms": 86000,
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
                "name": "Karan Mehta",
                "email": "karan@arcfront.dev",
                "avatar_color": "#8B5CF6",
                "role": "Solutions Architect",
            },
            {
                "name": "Elena Rostova",
                "email": "elena.rostova@meridianlogistics.example",
                "avatar_color": "#2563EB",
                "role": "Engineering Director (Meridian)",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Meera Iyer",
                "start_ms": 0,
                "end_ms": 11000,
                "text": "Thanks for taking the time, Elena. Now that Meridian Logistics is three weeks into production billing, what slowed your team down during onboarding?",
            },
            {
                "sequence_number": 2,
                "speaker": "Elena Rostova",
                "start_ms": 11000,
                "end_ms": 24000,
                "text": "Overall checkout cutover went smoothly, and your API error messages are crisp. Our biggest friction was setting up Okta SCIM roles for finance reviewers.",
            },
            {
                "sequence_number": 3,
                "speaker": "Karan Mehta",
                "start_ms": 24000,
                "end_ms": 37000,
                "text": "Right, our SCIM docs didn't clarify that read-only auditors still need explicit group mapping for invoice PDF downloads.",
            },
            {
                "sequence_number": 4,
                "speaker": "Elena Rostova",
                "start_ms": 37000,
                "end_ms": 51000,
                "text": "Exactly. Two other requests from our German entity: showing reverse-charge VAT wording cleanly on PDFs and replaying missed webhooks right from the dashboard.",
            },
            {
                "sequence_number": 5,
                "speaker": "Meera Iyer",
                "start_ms": 51000,
                "end_ms": 64000,
                "text": "Self-serve webhook replay is actually wrapping up in QA next week. We can turn on early access for Meridian once it lands on staging.",
            },
            {
                "sequence_number": 6,
                "speaker": "Karan Mehta",
                "start_ms": 64000,
                "end_ms": 75000,
                "text": "I'll also send over the updated Okta SCIM attribute template today and loop in tax ops on the EU reverse-charge footer.",
            },
            {
                "sequence_number": 7,
                "speaker": "Elena Rostova",
                "start_ms": 75000,
                "end_ms": 86000,
                "text": "That solves everything blocking our UK and Germany rollout in January. Appreciate the fast turnaround.",
            },
        ],
        "summary": {
            "overview": (
                "Three-week pilot check-in with Meridian Logistics. Checkout cutover succeeded, with onboarding "
                "feedback focused on clearer Okta SCIM role mapping docs, German reverse-charge VAT invoice text, "
                "and early access to dashboard webhook replay."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Meridian experienced Okta SCIM role friction for read-only finance auditors downloading invoice PDFs.",
                    "source_sequence": 2,
                    "timestamp_ms": 11000,
                },
                {
                    "text": "German entity expansion in January requires reverse-charge VAT text on generated invoice PDFs.",
                    "source_sequence": 4,
                    "timestamp_ms": 37000,
                },
                {
                    "text": "Dashboard webhook replay finishes QA next week and will be enabled early for Meridian.",
                    "source_sequence": 5,
                    "timestamp_ms": 51000,
                },
            ],
            "decisions": [
                {
                    "text": "Enable early-access self-serve webhook replay for Meridian Logistics next week.",
                    "source_sequence": 5,
                    "timestamp_ms": 51000,
                },
            ],
        },
        "chapters": [
            {
                "title": "Okta SCIM Onboarding Friction",
                "description": "Group mapping clarifications for read-only finance auditors.",
                "start_ms": 0,
                "end_ms": 37000,
            },
            {
                "title": "EU VAT Invoices & Webhook Replay",
                "description": "German reverse-charge copy and early-access webhook replay timeline.",
                "start_ms": 37000,
                "end_ms": 86000,
            },
        ],
        "action_items": [
            {
                "description": "Send updated Okta SCIM attribute guide and log EU reverse-charge VAT PDF ticket",
                "assignee": "Karan Mehta",
                "source_sequence": 6,
                "status": "pending",
                "due_date": date(2026, 12, 13),
                "completed_at": None,
            },
            {
                "description": "Enable Meridian Logistics on self-serve webhook replay early access",
                "assignee": "Meera Iyer",
                "source_sequence": 5,
                "status": "pending",
                "due_date": date(2026, 12, 16),
                "completed_at": None,
            },
        ],
        "bookmarks": [
            {
                "source_sequence": 4,
                "note": "January expansion dependency: German reverse-charge VAT invoice wording.",
            },
        ],
    },
    {
        "seed_key": "seed-design-system-review",
        "title": "Design System Review — Data Tables & Accessibility",
        "meeting_date": datetime(2026, 12, 3, 10, 30, 0),
        "duration_ms": 78000,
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
                "end_ms": 13000,
                "text": "Let's review the billing table audit. Right now muted status text drops below WCAG AA contrast on hover rows and numeric amounts jitter horizontally.",
            },
            {
                "sequence_number": 2,
                "speaker": "Priya Nair",
                "start_ms": 13000,
                "end_ms": 26000,
                "text": "Adding tabular-nums to currency columns fixes alignment immediately, and bumping our muted slate token to #525866 clears 4.5-to-1 contrast everywhere.",
            },
            {
                "sequence_number": 3,
                "speaker": "Aditya Kundlas",
                "start_ms": 26000,
                "end_ms": 39000,
                "text": "Also check keyboard accessibility on row action menus. Last week QA flagged that hover-only buttons stayed invisible during Tab navigation.",
            },
            {
                "sequence_number": 4,
                "speaker": "Sneha Kapoor",
                "start_ms": 39000,
                "end_ms": 52000,
                "text": "Right, we should always pair group-hover with group-focus-within so keyboard and screen-reader users get the exact same quick actions.",
            },
            {
                "sequence_number": 5,
                "speaker": "Priya Nair",
                "start_ms": 52000,
                "end_ms": 65000,
                "text": "On tablets below 1024 pixels, collapsing the filter rail into a slide-over drawer frees up 220 pixels so invoice IDs stop truncating.",
            },
            {
                "sequence_number": 6,
                "speaker": "Aditya Kundlas",
                "start_ms": 65000,
                "end_ms": 78000,
                "text": "Looks solid. Priya, update the shared table tokens this sprint, and Sneha, sign off on the tablet drawer spacing before freeze.",
            },
        ],
        "summary": {
            "overview": (
                "Design and frontend review standardized WCAG AA muted text contrast (#525866), tabular-nums "
                "currency alignment, group-focus-within keyboard action visibility, and tablet filter drawers "
                "across billing tables."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Currency columns will adopt tabular-nums and #525866 muted text for 4.5:1 contrast.",
                    "source_sequence": 2,
                    "timestamp_ms": 13000,
                },
                {
                    "text": "Row actions will pair group-hover with group-focus-within for full Tab-key accessibility.",
                    "source_sequence": 4,
                    "timestamp_ms": 39000,
                },
            ],
            "decisions": [
                {
                    "text": "Collapse secondary filter sidebars below 1024px to prevent invoice ID truncation.",
                    "source_sequence": 5,
                    "timestamp_ms": 52000,
                },
            ],
        },
        "chapters": [
            {
                "title": "Contrast & Numeric Alignment",
                "description": "WCAG AA muted tokens and tabular numerals for currency tables.",
                "start_ms": 0,
                "end_ms": 26000,
            },
            {
                "title": "Keyboard Focus & Tablet Drawer Layout",
                "description": "Focus-within row actions and responsive breakpoints below 1024px.",
                "start_ms": 26000,
                "end_ms": 78000,
            },
        ],
        "action_items": [
            {
                "description": "Apply tabular-nums, #525866 muted contrast, and group-focus-within on billing tables",
                "assignee": "Priya Nair",
                "source_sequence": 6,
                "status": "completed",
                "due_date": date(2026, 12, 5),
                "completed_at": datetime(2026, 12, 5, 16, 15, 0),
            },
            {
                "description": "Review and approve tablet filter-drawer spacing in staging",
                "assignee": "Sneha Kapoor",
                "source_sequence": 6,
                "status": "pending",
                "due_date": date(2026, 12, 13),
                "completed_at": None,
            },
        ],
        "bookmarks": [],
    },
    {
        "seed_key": "seed-weekly-team-standup",
        "title": "Weekly Team Standup — Core Platform",
        "meeting_date": datetime(2026, 11, 28, 9, 15, 0),
        "duration_ms": 68000,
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
                "role": "Solutions Architect",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Aditya Kundlas",
                "start_ms": 0,
                "end_ms": 12000,
                "text": "Quick weekly sync: SOC2 Type II audit evidence collection closes Thursday, so let's keep dependency PRs clean and reviewed promptly.",
            },
            {
                "sequence_number": 2,
                "speaker": "Rahul Verma",
                "start_ms": 12000,
                "end_ms": 26000,
                "text": "EU VAT tax-rate lookup tables passed staging checks yesterday. I'm waiting on final finance sign-off before flipping production.",
            },
            {
                "sequence_number": 3,
                "speaker": "Priya Nair",
                "start_ms": 26000,
                "end_ms": 40000,
                "text": "I fixed the two flaky Playwright tests in our customer portal CI pipeline by isolating test database state per worker.",
            },
            {
                "sequence_number": 4,
                "speaker": "Karan Mehta",
                "start_ms": 40000,
                "end_ms": 54000,
                "text": "Three enterprise pilots requested webhook signature SDK examples in TypeScript and Python ahead of next week's architecture calls.",
            },
            {
                "sequence_number": 5,
                "speaker": "Aditya Kundlas",
                "start_ms": 54000,
                "end_ms": 68000,
                "text": "Rahul, can you pair with Karan on those two webhook verification snippets once VAT sign-off wraps up today?",
            },
        ],
        "summary": {
            "overview": (
                "Core platform standup covered Thursday's SOC2 Type II evidence deadline, completion of EU VAT "
                "staging checks, CI flakiness fixes, and enterprise requests for TypeScript and Python webhook "
                "verification examples."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "SOC2 Type II evidence collection closes Thursday.",
                    "source_sequence": 1,
                    "timestamp_ms": 0,
                },
                {
                    "text": "EU VAT lookup tables passed staging checks awaiting finance approval.",
                    "source_sequence": 2,
                    "timestamp_ms": 12000,
                },
                {
                    "text": "Isolated worker test databases eliminated two flaky portal CI tests.",
                    "source_sequence": 3,
                    "timestamp_ms": 26000,
                },
            ],
            "decisions": [
                {
                    "text": "Publish TypeScript and Python webhook signature verification examples for pilot prospects.",
                    "source_sequence": 5,
                    "timestamp_ms": 54000,
                },
            ],
        },
        "chapters": [
            {
                "title": "SOC2, EU VAT & CI Stability Updates",
                "description": "Round-robin progress on compliance, tax tables, and test isolation.",
                "start_ms": 0,
                "end_ms": 40000,
            },
            {
                "title": "Enterprise SDK Examples",
                "description": "Follow-up snippets for webhook signature verification.",
                "start_ms": 40000,
                "end_ms": 68000,
            },
        ],
        "action_items": [
            {
                "description": "Publish TypeScript and Python webhook signature verification examples",
                "assignee": "Rahul Verma",
                "source_sequence": 5,
                "status": "completed",
                "due_date": date(2026, 12, 1),
                "completed_at": datetime(2026, 12, 1, 14, 0, 0),
            },
            {
                "description": "Submit engineering access-control logs for SOC2 Type II audit",
                "assignee": "Aditya Kundlas",
                "source_sequence": 1,
                "status": "completed",
                "due_date": date(2026, 11, 29),
                "completed_at": datetime(2026, 11, 29, 17, 10, 0),
            },
        ],
        "bookmarks": [],
    },
    {
        "seed_key": "seed-q4-performance-audit",
        "title": "Q4 Operations & Cloud Cost Optimization Review",
        "meeting_date": datetime(2026, 11, 24, 17, 0, 0),
        "duration_ms": 84000,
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
                "name": "Vikram Joshi",
                "email": "vikram@arcfront.dev",
                "avatar_color": "#14B8A6",
                "role": "Cloud Infrastructure Lead",
            },
            {
                "name": "Rohan Das",
                "email": "rohan@arcfront.dev",
                "avatar_color": "#6366F1",
                "role": "Business Operations & Finance",
            },
        ],
        "segments": [
            {
                "sequence_number": 1,
                "speaker": "Rohan Das",
                "start_ms": 0,
                "end_ms": 14000,
                "text": "Our November cloud bill came in 14 percent above forecast, mostly driven by cross-AZ data transfer and idle overnight staging clusters.",
            },
            {
                "sequence_number": 2,
                "speaker": "Vikram Joshi",
                "start_ms": 14000,
                "end_ms": 28000,
                "text": "Moving S3 artifact traffic onto private VPC endpoints cuts NAT gateway egress by roughly 34 percent, saving $3,200 a month immediately.",
            },
            {
                "sequence_number": 3,
                "speaker": "Aditya Kundlas",
                "start_ms": 28000,
                "end_ms": 42000,
                "text": "We can also scale non-critical staging workers down to zero between 9 PM and 7 AM IST while keeping an instant Slack wake command.",
            },
            {
                "sequence_number": 4,
                "speaker": "Rohan Das",
                "start_ms": 42000,
                "end_ms": 56000,
                "text": "That saves another $1,900 monthly. Also, we renew our observability vendor next month—have log retention volumes stabilized?",
            },
            {
                "sequence_number": 5,
                "speaker": "Vikram Joshi",
                "start_ms": 56000,
                "end_ms": 70000,
                "text": "Once we drop verbose debug health-check logs at the ingress proxy, daily ingestion falls by 40 percent without losing trace visibility.",
            },
            {
                "sequence_number": 6,
                "speaker": "Aditya Kundlas",
                "start_ms": 70000,
                "end_ms": 84000,
                "text": "Great. Vikram, ship the VPC endpoints and health-log filter this week so Rohan has updated run-rate numbers before Q1 budget lock.",
            },
        ],
        "summary": {
            "overview": (
                "Engineering, infrastructure, and finance operations reviewed November cloud spend overruns and "
                "agreed on VPC endpoints (-34% NAT egress), overnight staging scale-to-zero, and ingress debug-log "
                "filtering ahead of the observability renewal and Q1 budget lock."
            ),
            "generation_method": "seeded",
            "key_points": [
                {
                    "text": "Private VPC S3 endpoints save ~$3,200/month by cutting NAT gateway egress by 34%.",
                    "source_sequence": 2,
                    "timestamp_ms": 14000,
                },
                {
                    "text": "Overnight staging scale-to-zero saves ~$1,900/month with an on-demand Slack wake trigger.",
                    "source_sequence": 3,
                    "timestamp_ms": 28000,
                },
                {
                    "text": "Dropping verbose health-check logs at ingress reduces log ingestion by 40% before vendor renewal.",
                    "source_sequence": 5,
                    "timestamp_ms": 56000,
                },
            ],
            "decisions": [
                {
                    "text": "Enable private S3 VPC endpoints and overnight staging scale-to-zero before Q1 budget lock.",
                    "source_sequence": 6,
                    "timestamp_ms": 70000,
                },
            ],
        },
        "chapters": [
            {
                "title": "NAT Egress & Staging Compute Savings",
                "description": "VPC endpoints and scheduled scale-down for staging environments.",
                "start_ms": 0,
                "end_ms": 42000,
            },
            {
                "title": "Log Ingestion & Observability Renewal",
                "description": "Filtering verbose ingress health logs ahead of Q1 budget lock.",
                "start_ms": 42000,
                "end_ms": 84000,
            },
        ],
        "action_items": [
            {
                "description": "Configure private S3 VPC endpoints and drop ingress health-check debug logs",
                "assignee": "Vikram Joshi",
                "source_sequence": 6,
                "status": "pending",
                "due_date": date(2026, 12, 16),
                "completed_at": None,
            },
            {
                "description": "Update Q1 infrastructure cost model for observability contract renewal",
                "assignee": "Rohan Das",
                "source_sequence": 4,
                "status": "pending",
                "due_date": date(2026, 12, 19),
                "completed_at": None,
            },
        ],
        "bookmarks": [
            {
                "source_sequence": 2,
                "note": "Immediate cost win: private VPC endpoints save $3,200/mo (-34% NAT egress).",
            },
        ],
    },
]
