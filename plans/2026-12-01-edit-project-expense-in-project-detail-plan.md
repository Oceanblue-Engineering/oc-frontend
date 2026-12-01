# Project Expense Editing in Project Detail

**Date:** 2026-12-01
**Status:** Implemented
**App(s):** dashboard

## Objective

Let owners and managers edit an existing expense directly from the Expenses tab at `/projects/:projectId/analytics`. Open the selected record in the existing project expense modal, save it against the same project, and refresh the table and financial data.

## Current behavior

- Project Detail loads expenses via `GET /api/v1/projects/:id/expenses`. Its expense table supports adding records and shows the Delete action to owners.
- `PATCH /api/v1/expense/:id` already accepts updates from owners and managers. The controller sets `projectId` to null when omitted and sets `adminId` to the editor, which can change the displayed Recorded By value.

## Files to modify

| File | Change |
| --- | --- |
| `OB-frontend/components/ProjectAnalytics/ProjectExpensesTable.tsx` | Add a role-gated row Edit action and update the Actions column and empty-state layout. |
| `OB-frontend/pages/ProjectDetailAnalytics.tsx` | Track the selected expense, open the appropriate modal mode, and reload project data after a successful save. |
| `OB-frontend/components/ProjectAnalytics/ProjectExpenseModal.tsx` | Initialize the shared form for add or edit and call the existing update service in edit mode. |

Reuse `OB-frontend/services/Expense/updateExpense.ts` and the `ProjectExpense` type in `OB-frontend/services/ProjectAnalytics/projectAnalytics.service.ts`.

## Implementation steps

1. Add an `onEditExpense` callback to the table and a keyboard-accessible Edit button with a translated accessible name. Owners see Edit and Delete. Managers see Edit. Use the same Actions-column condition for the header, data rows, loading state, and empty state.
2. In Project Detail, pass the selected `ProjectExpense` into the modal. Clear it when closing or opening Add Expense from any entry point. Ensure reopening or selecting another row initializes fresh form and category-picker state. Use the existing `loadData(false)` refresh after successful creation or editing so the table, expense summaries, and project financial figures use the latest data.
3. Add an optional expense prop to the modal and use it to choose add or edit mode. Prefill category, amount, date, and notes. Follow the table's legacy field conventions for missing values. Prefer an explicitly empty `notes` value over a legacy description in the form and table. Preserve the persisted calendar day when formatting the date for the input. Leave a missing or invalid date blank for correction. Load default location data for the existing add flow only.
4. Reuse the category picker and form controls with an edit title, Save action, and update success and error messages from existing translation keys. Require a nonblank category, finite positive amount within the existing input precision, and valid date. Allow the user to clear notes.
5. In edit mode, call `updateExpense(expense._id, payload)`. Include the analytics route's `projectId` in every edit request. Send category and amount from the form. Send the date when changed to preserve the stored timestamp on a notes-only edit. Send notes when changed, including an empty string to clear them. Omit location from the edit payload. Preserve inputs on failure, display the API error with a translated fallback, and prevent duplicate submissions while saving. Close the modal and refresh project data on success.

## Data model and API

This is a dashboard-only change that uses the existing `Expense` schema, update endpoint, and backend role restrictions. The endpoint's current Recorded By behavior applies on edit. Location and project reassignment are outside this feature.

## Verification

Run `npm run build` from `OB-frontend`. With the dashboard and API available, verify the following and record any checks that could not be run.

- Sign in as an owner and a manager. Confirm the action layout and save an edit as each role. Confirm admin and cashier views omit Edit.
- Open two expenses in succession, including one with a custom category. Verify prefill, cancel an unsaved change, and reopen to check that unsaved values do not carry over.
- Edit category, amount, and date. Verify the same record remains in the same project after reloading, the table and affected totals refresh, and the PATCH payload carries `projectId`.
- Edit only notes, then clear them. Confirm the date timestamp and location stay unchanged and the cleared notes display correctly.
- Try an invalid amount or missing date. Simulate a rejected update and confirm that the modal retains inputs and allows retry. Confirm one submission produces one update.
- Verify that Add Expense still creates a record linked to the project and the owner's Delete flow still works. Check loading and empty rows for both authorized and other roles.
