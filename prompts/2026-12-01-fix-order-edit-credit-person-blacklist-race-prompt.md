# Antigravity Prompt for the Order Edit Credit Person Blacklist Race

**Plan:** `OB-frontend/plans/2026-12-01-fix-order-edit-credit-person-blacklist-race-plan.md` (Approved)
**Report to write:** `OB-frontend/reports/2026-12-01-fix-order-edit-credit-person-blacklist-race-report.md`
**App:** `OB-frontend` (workspace root is OceanBlue)

## Read first

Read the approved plan, `AGENTS.md`, `.agent/rules/oceanblue-workflow.md`, `CLAUDE.md`, `OB-frontend/CLAUDE.md`, `OB-frontend/AGENT.md`, and `OB-frontend/.agent/rules/`. Review the list reconciliation and Add New customer handler in `OB-frontend/pages/OrderEditPOS.tsx`.

## Task

Fix the remaining Order Edit race. A successful customer-list response can arrive first with an ID marked blacklisted, after which the original create response can reinsert that ID as active. Preserve the list's blacklist decision across both response orders.

## Steps

1. Remember blacklisted IDs from the full successful list before filtering candidates. Reset and scope this state to the current Order Edit load.
2. Use the remembered decision in Add New success. A blocked ID must stay out of local candidates and must not be auto-selected by the late create response. Preserve the previous selection in that case. Keep eligible create, deduplication, and delayed or failed list behavior covered by the plan.
3. Limit changes to `OB-frontend/pages/OrderEditPOS.tsx`. Preserve shared picker behavior, existing customer display, order payloads, and server-side validation. Keep current dependencies and API contracts.

## Verification and handoff

Run `npm run build` from `OB-frontend` and verify both response orderings and the regression cases in the plan. Write the report using `plans/rules/planning-rules.md`, record any unverified cases, and update this plan to `Implemented` or `Blocked`. Summarize the result in Myanmar.
