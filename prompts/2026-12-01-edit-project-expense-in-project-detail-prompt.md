# Antigravity Prompt for Project Expense Editing

**Plan:** `OB-frontend/plans/2026-12-01-edit-project-expense-in-project-detail-plan.md` (Approved)
**Report:** `OB-frontend/reports/2026-12-01-edit-project-expense-in-project-detail-report.md`
**App:** `OB-frontend` (workspace root is OceanBlue)

## Read first

- The approved plan, `AGENTS.md`, `.agent/rules/oceanblue-workflow.md`, and `CLAUDE.md`.
- `OB-frontend/CLAUDE.md`, `OB-frontend/AGENT.md`, and the code style, design system, and error handling rules in `OB-frontend/.agent/rules/`.
- The three implementation files below and the existing `OB-frontend/services/Expense/updateExpense.ts` service.

## Task

Add direct editing to expenses in Project Detail. Reuse the existing project expense modal and update endpoint. Keep the expense linked to its current project and reload the displayed project expenses and financial data after a successful save.

## Steps

1. In `OB-frontend/components/ProjectAnalytics/ProjectExpensesTable.tsx`, add an accessible row Edit action for owners and managers. Keep Delete available to owners and align the Actions column across rows, headers, and loading and empty states.
2. In `OB-frontend/pages/ProjectDetailAnalytics.tsx`, wire the selected expense into the modal. Reset selection on close and for every Add entry point. Use `loadData(false)` after a successful save.
3. In `OB-frontend/components/ProjectAnalytics/ProjectExpenseModal.tsx`, prefill category, amount, date, and notes for the selected record. Support legacy fields, preserve the calendar day, and allow clearing notes. Reuse existing translations and controls. Keep default location loading in add mode.
4. Save edits with `updateExpense(expense._id, payload)`. Always send the analytics route's `projectId`. Include category and amount, include date and notes when changed, and use an empty string to clear notes. Omit location. Validate input, prevent duplicate submissions, and keep the modal and inputs available when a save fails.

## Constraints

Limit implementation to the three files above. Reuse the existing API and data model and follow the approved plan for edge cases. Use the existing role rules and Recorded By behavior. Keep secrets out of logs and code. Ask the user before committing or pushing.

## Verification and handoff

Run `npm run build` from `OB-frontend` and follow the plan's manual checks. Record the results and any unverified checks in the report using `plans/rules/planning-rules.md`. Set the plan status to `Implemented` when complete or `Blocked` if a blocker prevents completion. Summarize the outcome and report path in Myanmar.
