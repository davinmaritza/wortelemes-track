# Project Rules — Wortelemes

Rules for AI assistants working on this repository. These rules are vendor-neutral. An AI application may load them directly or through a verified native adapter.

## Source of Truth

- **Repository** is the source of truth for implementation state. Inspect code, configuration, schema, and validation results before claiming what exists.
- **Notion** is the source of truth for project knowledge, architecture, decisions, tasks, issues, progress, memory, and history. The root page is `Wortelemes`.
- **Requirements** describe desired change. A requirement is not evidence that the change is implemented.
- **Local fallback** files under `docs/ai/` are snapshots, not an independent knowledge authority. Reconcile them with Notion when access returns.

## Start of Session

1. **Detect** the active AI, host application, tools, permissions, and project scope.
2. **Read** this file and `docs/ai/AI_CONTEXT.md`.
3. **Open** the Notion `Wortelemes` root page, then `18. AI Context` and `01. Current State`.
4. **Read** relevant `05. Project Decisions`, `15. Project Memory`, `07. Features & Modules`, `12. Known Issues & Technical Debt`, and `17. Tasks & Next Steps`.
5. **Inspect** the actual repository areas affected by the task.
6. **Reconcile** conflicts. Prefer current repository evidence for implementation facts.
7. **Plan**, implement, validate, update knowledge, and synchronize Notion.

Do not assume rules or context are automatically loaded. Open them explicitly with available tools. Do not claim persistent memory or automatic cross-session recovery.

## Change Workflow

`Detect Runtime -> Read Context -> Inspect Repository -> Understand Task -> Plan -> Implement -> Validate -> Update Knowledge -> Sync Notion or Record Pending Sync -> Update Context`

## Work Rules

- **Scope** changes to the requested task. Avoid unrelated refactors.
- **Simplify** before adding abstractions. Apply YAGNI and KISS.
- **Preserve** public behavior unless the task explicitly changes it.
- **Handle** errors and validation explicitly. Never silence checks to pass.
- **Validate** with available build, lint, and test commands. Report actual results. Do not claim validation was run when it was not.
- **Secure** data by default. Never expose `buy_price`, credentials, tokens, secrets, or sensitive personal data in public responses or knowledge stores.
- **Accessibility** is required for user-facing UI. Use semantic HTML, keyboard access, visible focus, labels, and sufficient contrast.
- **No placeholders** such as `// TODO` or `/* rest of code */` in delivered code.

## Knowledge Synchronization

After meaningful work:

1. **Update** Notion `01. Current State` when project state changes.
2. **Update** `05. Project Decisions` for new or superseded decisions. Preserve old decisions and mark them `SUPERSEDED`.
3. **Update** `07. Features & Modules` when behavior or implementation changes.
4. **Update** `12. Known Issues & Technical Debt` for new or resolved issues.
5. **Update** `17. Tasks & Next Steps` and `13. Progress & Milestones` when status changes.
6. **Update** `14. Changelog` for user-visible changes.
7. **Update** `15. Project Memory` for durable lessons and constraints.
8. **Update** `18. AI Context` last, with current work, next action, validation, and sync status.
9. **Sync** changes through an authorized Notion connection and verify the tool result.
10. **Record pending sync** in `docs/ai/PENDING_NOTION_SYNC.md` when Notion cannot be written. A draft is not a synchronized page.

## Prohibitions

- **Never** store passwords, API keys, tokens, private keys, database credentials, or secrets in Notion, rules files, drafts, logs, or chat output.
- **Never** create duplicate project root pages or competing rule sources.
- **Never** overwrite newer Notion content blindly. Reread the target section before editing.
- **Never** treat another project's repository, memory, or Notion pages as facts about Wortelemes.
- **Never** claim Notion synchronization without a verified successful tool result.

## Loading in a New Session

- **Native adapter**: OpenCode reads root `AGENTS.md`; that file points to this document.
- **Explicit read**: open `docs/ai/PROJECT_RULES.md` and `docs/ai/AI_CONTEXT.md` with file tools.
- **Notion**: open the `Wortelemes` root page and read `18. AI Context` plus `01. Current State`.
