# Antigravity Prompt for Credit Person Picker Follow-up Fixes

**Plan:** `OB-frontend/plans/2026-12-01-fix-credit-person-picker-follow-up-plan.md` (Approved)
**Report to write:** `OB-frontend/reports/2026-12-01-fix-credit-person-picker-follow-up-report.md`
**App:** `OB-frontend` (workspace root is OceanBlue)

## Read first

Read the approved plan, `AGENTS.md`, `.agent/rules/oceanblue-workflow.md`, `CLAUDE.md`, `OB-frontend/CLAUDE.md`, `OB-frontend/AGENT.md`, and `OB-frontend/.agent/rules/`.

## Task

Fix the two reviewed defects in Credit Person Search. In `OB-frontend/components/Orders/CheckoutCreditPersonPicker.tsx`, take results out of the Tab sequence and keep arrow-key navigation and focus restoration working. In `OB-frontend/pages/OrderEditPOS.tsx`, preserve newly created profiles when a late initial customer-list response does not include them.

## Steps

1. Set listbox option buttons to `tabIndex={-1}`. Preserve the input's active-descendant, IME, pointer, and Clear behavior. Restore focus to the trigger after Enter selects an option.
2. Reconcile late Order Edit list snapshots with locally created customers by ID, keeping server entries authoritative, applying existing blacklist filtering, and preserving auto-selection by name and phone. Keep display-only customers separate from search results.
3. Preserve the existing save payload, including `creditPersonId: null` when cleared.

## Constraints

Limit implementation to the two files listed in the plan. Use existing dependencies and API contracts. Keep secrets out of logs and code. Commit or push only on user request.

## Verification and handoff

Run `npm run build` in `OB-frontend` and follow the keyboard and delayed-response checks in the plan. Record the results and any unverified checks using `plans/rules/planning-rules.md`. Update this follow-up plan's status to `Implemented` or `Blocked` as applicable and summarize the outcome and report path in Myanmar.
