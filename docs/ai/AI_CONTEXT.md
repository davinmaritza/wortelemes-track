# AI Context — Wortelemes

Local fallback snapshot. Notion is the authoritative knowledge store. Reconcile this file with Notion before relying on it.

## Identity

- Project: Wortelemes.
- Repository: `C:/Users/Despair/Documents/pc/repos/wortelemes-track`.
- Branch: `master`.
- Last inspected commit: `9831268`.
- Active runtime observed: OpenCode with Hy4 flash Free. Recheck in every session.

## Knowledge Sources

- Notion root: https://app.notion.com/p/42813039c76781938380e60880443a14
- Notion `18. AI Context`: https://app.notion.com/p/42913039c76781e2826dc1c345d58fd6
- Notion `01. Current State`: https://app.notion.com/p/42913039c7678154964ef32c0c2225ff
- Vendor-neutral rules: `docs/ai/PROJECT_RULES.md`
- Native adapter: root `AGENTS.md`

## Current Objective

Build and synchronize the Project Knowledge System.

## Last Completed Work

Removed all dummy data, kept the catalog empty, connected Supabase and Vercel, and deployed commit `9831268`.

## Current State

- Production URL: https://collections.wortelemes.com.
- Supabase project: `wortelemes-track`. All five tables contain zero rows.
- Public APIs return empty arrays from Supabase.
- Admin writes through API routes with local cache fallback.
- Detail view uses `?car=id`.
- No dummy data remains in code or schema SQL.

## Next Action

Implement secure server-side admin authentication and remove `buy_price` from public inventory responses.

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

- `npm run build` passed at commit `9831268` with a Node memory limit.
- Browser and production API checks passed.
- Lint failed with pre-existing errors.
- Tests were not run because no test suite exists.

## Last Context Update

2026-12-01. Exact time not recorded.

## Last Successful Notion Sync

2026-12-01. Root page and 19 child pages created and verified by fetch.

## Loading Procedure

Open `docs/ai/PROJECT_RULES.md` and this file explicitly. If Notion MCP is available, open the root page and read `18. AI Context` and `01. Current State` before work. Do not assume automatic loading.
