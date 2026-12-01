# Antigravity Prompt for Credit Person Search in POS Checkout and Order Edit

**Plan:** `OB-frontend/plans/2026-12-01-pos-credit-person-search-plan.md` (Approved)
**Report to write:** `OB-frontend/reports/2026-12-01-pos-credit-person-search-report.md`
**App:** `OB-frontend` (workspace root is OceanBlue)

## Read first

Read the approved plan, `AGENTS.md`, `.agent/rules/oceanblue-workflow.md`, `CLAUDE.md`, `OB-frontend/CLAUDE.md`, `OB-frontend/AGENT.md`, and `OB-frontend/.agent/rules/`. Read the current Credit Person selectors and Add New flows in `OB-frontend/pages/POS.tsx` and `OB-frontend/pages/OrderEditPOS.tsx`.

## Task

Use a shared searchable Credit Person picker beside Add New in POS Checkout and Order Edit Checkout. Filter each page's existing active list locally by partial names and phone numbers, including formatted numbers and Myanmar digits.

## Steps

1. Create `OB-frontend/components/Orders/CheckoutCreditPersonPicker.tsx` and integrate it in `OB-frontend/pages/POS.tsx` and `OB-frontend/pages/OrderEditPOS.tsx`. Keep the committed ID controlled by each page and query state local to the picker.
2. Show name, phone, and optional address in a bounded results list. Support selecting and clearing, empty and no-match states, touch, keyboard navigation, and IME composition as specified in the plan.
3. Add the search placeholder, clear action, and no-match translations in `OB-frontend/translations/en.ts` and `OB-frontend/translations/my.ts`. Reuse existing labels where possible.
4. Preserve both Add New and auto-select flows, optional selection for Paid and Credit, blacklist filtering, receipt and order payload behavior, and the existing reset after a successful new sale.
5. In Order Edit, preselect and display the current customer when data is available. Preserve the selection on search dismissal and unrelated edits. Keep display-only customer data out of the eligible search results. Save the replacement ID when selected or `creditPersonId: null` when cleared to Walk-in.

## Constraints

Limit implementation to the files listed in the plan. Follow existing UI patterns and keep search client-side. Leave API, models, dependencies, and credit-management screens outside the change. Keep secrets out of logs and code. Commit or push only on user request.

## Verification and handoff

Run `npm run build` in `OB-frontend` and follow the plan's manual checklist. Record check results and any unverified items in the report using `plans/rules/planning-rules.md`. Set the plan status to `Implemented` or `Blocked` as applicable. Summarize the outcome and report path in Myanmar.
