# AI Context — Wortelemes

Local fallback snapshot. Notion is the authoritative knowledge store. Reconcile this file with Notion before relying on it.

## Identity

- Project: Wortelemes.
- Repository: `C:/Users/Despair/Documents/pc/repos/wortelemes-track`.
- Branch: `master`.
- Last inspected commit: `bb6bd92` (learning work is uncommitted).
- Active runtime observed: Codex Desktop, GPT-6.1, Windows PowerShell. Recheck in every session.

## Knowledge Sources

- Notion root: https://app.notion.com/p/42813039c76781938380e60880443a14
- Notion `18. AI Context`: https://app.notion.com/p/42913039c76781e2826dc1c345d58fd6
- Notion `01. Current State`: https://app.notion.com/p/42913039c7678154964ef32c0c2225ff
- Vendor-neutral rules: `docs/ai/PROJECT_RULES.md`
- Native adapter: root `AGENTS.md`

## Current Objective

Implement the client's private, mobile-first Japanese learning module. Each family member has a separate account/password. The casual 3D offer is explicitly out of scope.

## Last Completed Work

2026-12-20: implemented `/belajar`, `/belajar/admin`, protected learning APIs, Supabase Auth account management, private R2 media integration, a 1 GiB quota, and a separate database migration. Imported the client's original media locally into 25 draft lessons (114 files, 497,515,841 bytes). No learning deployment or production database migration was performed.

The previous collections deployment snapshot at `9831268` dates from 2026-12-01 and was not reverified against production during this work.

## Current State

### Verified in the repository, 2026-12-20

- Learning materials require server-verified individual family access; admin authentication reuses the existing server-side admin session.
- The new learning database client requires the service-role key and does not fall back to the public anon key for privileged writes.
- Development without the service-role key uses `.local/learning`. Production fails explicitly when required configuration is absent.
- The local env has only the Supabase URL/anon-key variable names configured; admin, service-role, and R2 configuration still need production setup. Do not print secret values.
- All 25 imported client lessons remain drafts. The old HTML is not treated as the latest curriculum. New HTML is still pending from the client.
- Original materials and local catalogs are Git-ignored and are not in `public/`.
- Progress is per account/browser, with JSON backup/restore; no server-side progress sync or offline-media claim.
- `npm run dev` uses Webpack after a reproduced Turbopack dev reload loop. Standard production `next build` passes.
- Preferred subdomain is still unconfirmed; `belajar.wortelemes.com` is a configurable draft default, not a deployed URL.
- Expense evidence is in `docs/learning/EXPENSES-2026-12.md`; the domain's January payment is historical and not counted as December spending.

### Historical collections snapshot (2026-12-01; not production-verified this session)

- Production URL: https://collections.wortelemes.com.
- Supabase project: `wortelemes-track`. All five tables contain zero rows.
- Public APIs return empty arrays from Supabase.
- Admin writes through API routes with local cache fallback.
- Detail view uses `?car=id`.
- No dummy data remains in code or schema SQL.

## Next Action

Apply `src/lib/supabase/learning-schema.sql`, configure production admin/Supabase/R2, confirm the learning host, migrate local media to private production storage, create real family accounts, and verify access revocation and playback on Safari iPhone. Obtain the latest client HTML before treating imported draft material as final. Reconcile the historical collections notes below with current repository/Notion evidence before working on collections.

## Active Constraints

- Repository is implementation truth.
- Notion is knowledge truth.
- No secrets or credential values in knowledge stores.
- Empty catalog is valid.
- Indonesian UI copy.
- Orange is the single visual accent.

## Important Decisions

- Empty Supabase response stays empty.
- API-first admin with localStorage fallback.
- No mock fallbacks.
- Detail view has a shareable URL.
- Orange visual identity replaces earlier blue and red guidance.

## Known Issues

Current learning release blockers: production credentials/services and DNS are not configured or tested; database migration and real multi-user login/R2 playback are not verified. Local UI/browser/API validation passed; this is not a live release.

The following issues were recorded on 2026-12-01 and are historical, not a statement of current implementation. The existing `src/lib/auth.ts` now contains server-side admin verification; do not reimplement it based on the old PIN note:

- PIN validation is client-side.
- `GET /api/inventory` currently maps `buy_price`.
- Supabase RLS policies are permissive.
- No automated test suite.
- `npm run lint` fails with pre-existing errors.

## Do Not Change

- Empty catalog behavior.
- No-dummy-data rule.
- Production URL.
- Orange visual identity.

## Validation

2026-12-20 learning work: `npm test` passed 11 tests; API smoke checks passed (authorization, draft/save/publish, streamed upload, byte ranges, attachment guard, cleanup, private shell, manifest); production build passed. Chromium UI checks passed at six viewport widths, including video metadata, persistent local progress, and unsaved-edit confirmation, with no runtime errors. The production build's localhost runtime also passed mobile login hydration, anonymous catalog denial, noindex, collections-root preservation, and learning-host rewrite checks. Full lint passed with zero errors/warnings after ignoring local materials/test evidence. Physical iPhone, production Auth/R2, and migration execution remain unverified.

Historical validation:

- `npm run build` passed at commit `9831268` with a Node memory limit.
- Browser and production API checks passed.
- Lint failed with pre-existing errors.
- Tests were not run because no test suite exists.

## Last Context Update

2026-12-20. Notion MCP was unavailable; changes are recorded in `docs/ai/PENDING_NOTION_SYNC.md` and are not claimed synchronized.

## Last Successful Notion Sync

2026-12-01. Root page and 19 child pages created and verified by fetch.

## Loading Procedure

Open `docs/ai/PROJECT_RULES.md` and this file explicitly. If Notion MCP is available, open the root page and read `18. AI Context` and `01. Current State` before work. Do not assume automatic loading.
