# AI Context — Wortelemes

Local fallback snapshot. Notion is the authoritative knowledge store. Reconcile this file with Notion before relying on it.

## Identity

- Project: Wortelemes.
- Repository: `C:/Users/Despair/Documents/pc/repos/wortelemes-track`.
- Branch: `master`.
- Last inspected application commit: `bf3e67dd5f54c2859b7ef2650176451a84b3b776` (pushed to `master`).
- Active runtime observed: Codex Desktop, GPT-6.1, Windows PowerShell. Recheck in every session.

## Knowledge Sources

- Notion root: https://app.notion.com/p/42813039c76781938380e60880443a14
- Notion `18. AI Context`: https://app.notion.com/p/42913039c76781e2826dc1c345d58fd6
- Notion `01. Current State`: https://app.notion.com/p/42913039c7678154964ef32c0c2225ff
- Vendor-neutral rules: `docs/ai/PROJECT_RULES.md`
- Native adapter: root `AGENTS.md`

## Current Objective

Maintain the deployed private, mobile-first Japanese learning module. Each family member has a separate account/password. The casual 3D offer is explicitly out of scope.

## Last Completed Work

2026-12-21: pushed application commit `bf3e67d` to GitHub `master`; Vercel production is Ready at `https://collections.wortelemes.com/belajar`. Applied the learning migration, created the dedicated private R2 bucket `wortelemes-learning`, configured production/CORS, and migrated 114 media files (497,515,841 bytes) plus 25 draft lessons. Verified real individual logins, access revocation, private signed media/range requests, and mobile rendering. Temporary test users/modules were deleted. See `docs/learning/DEPLOYMENT.md`.

The previous collections deployment snapshot at `9831268` dates from 2026-12-01 and was not reverified against production during this work.

## Current State

### Verified in the repository and production, 2026-12-21

- Learning materials require server-verified individual family access; admin authentication reuses the existing server-side admin session.
- The new learning database client requires the service-role key and does not fall back to the public anon key for privileged writes.
- Development without the service-role key uses `.local/learning`. Production fails explicitly when required configuration is absent.
- Vercel already held the production admin/Supabase/R2 configuration. Dedicated learning bucket configuration was added; the migration and production access were verified. Local environment files and pulled credentials remain ignored. Do not print secret values.
- All 25 imported client lessons remain drafts in production. The old HTML is not treated as the latest curriculum. New HTML is still pending from the client.
- Original materials and local catalogs are Git-ignored and are not in `public/`.
- Progress is per account/browser, with JSON backup/restore; no server-side progress sync or offline-media claim.
- `npm run dev` uses Webpack after a reproduced Turbopack dev reload loop. Standard production `next build` passes.
- Learning is live at `https://collections.wortelemes.com/belajar`; admin is `/belajar/admin`. Preferred subdomain is still unconfirmed; `belajar.wortelemes.com` has no DNS and is not a deployed URL.
- Expense evidence is in `docs/learning/EXPENSES-2026-12.md`; the domain's January payment is historical and not counted as December spending.

### Historical collections snapshot (2026-12-01; not production-verified this session)

- Production URL: https://collections.wortelemes.com.
- Supabase project: `wortelemes-track`. All five tables contain zero rows.
- Public APIs return empty arrays from Supabase.
- Admin writes through API routes with local cache fallback.
- Detail view uses `?car=id`.
- No dummy data remains in code or schema SQL.

## Next Action

Create permanent family accounts through admin, review/publish the draft lessons, obtain the latest client HTML, and verify Safari iPhone playback/upload. Confirm and configure a dedicated learning subdomain if desired; the `/belajar` production URL is already active. Reconcile historical collections notes with current repository/Notion evidence before working on collections.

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

The learning module is deployed with database/private storage verified. Remaining setup: permanent family accounts, content review/publishing, latest client HTML, optional dedicated subdomain DNS, and physical Safari iPhone checks. Progress remains browser-local per account.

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

2026-12-21 deployment: GitHub push and Vercel Ready verified; migration and 114 ready media/25 drafts read back from production. Two temporary family accounts tested separate passwords, Secure/HttpOnly cookies, draft/admin isolation, access revocation, and signed R2 range requests. Both test users and the temporary module were deleted. Live mobile login rendered without overflow/runtime errors. Dedicated subdomain DNS and physical iPhone remain pending.

2026-12-20 learning work: `npm test` passed 11 tests; API smoke checks passed (authorization, draft/save/publish, streamed upload, byte ranges, attachment guard, cleanup, private shell, manifest); production build passed. Chromium UI checks passed at six viewport widths, including video metadata, persistent local progress, and unsaved-edit confirmation, with no runtime errors. The production build's localhost runtime also passed mobile login hydration, anonymous catalog denial, noindex, collections-root preservation, and learning-host rewrite checks. Full lint passed with zero errors/warnings after ignoring local materials/test evidence. Physical iPhone, production Auth/R2, and migration execution remain unverified.

Historical validation:

- `npm run build` passed at commit `9831268` with a Node memory limit.
- Browser and production API checks passed.
- Lint failed with pre-existing errors.
- Tests were not run because no test suite exists.

## Last Context Update

2026-12-21. Notion MCP was unavailable; changes are recorded locally in `docs/ai/PENDING_NOTION_SYNC.md` and are not claimed synchronized. Internal notes and the expense report are excluded from the public repository/deployment.

## Last Successful Notion Sync

2026-12-01. Root page and 19 child pages created and verified by fetch.

## Loading Procedure

Open `docs/ai/PROJECT_RULES.md` and this file explicitly. If Notion MCP is available, open the root page and read `18. AI Context` and `01. Current State` before work. Do not assume automatic loading.
