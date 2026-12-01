# Report: Search for a Credit Person in POS Checkout and Order Edit

**Date:** 2026-12-01
**Plan:** `OB-frontend/plans/2026-12-01-pos-credit-person-search-plan.md`
**Prompt:** `OB-frontend/prompts/2026-12-01-pos-credit-person-search-prompt.md`
**Status:** Implemented

## Summary
Replaced the native Credit Person `<select>` controls in POS Checkout and Order Edit Checkout with a shared searchable `CheckoutCreditPersonPicker` component positioned beside each screen's existing Add New action. Implemented client-side partial name and normalized phone matching (supporting ASCII and Myanmar digits `၀၁၂၃၄၅၆၇၈၉`, formatted punctuation, keyboard navigation, IME composition safety, touch/pointer selection, and bounded scrolling), separated display-only existing customer data from eligible search results in Order Edit, and preserved all existing create, auto-select, blacklist, optional Paid/Credit, Walk-in (`creditPersonId: null`), and receipt behaviors.

## Files Changed
- `OB-frontend/components/Orders/CheckoutCreditPersonPicker.tsx` — created: shared searchable Credit Person picker with controlled `selectedId` / `onSelect` and local temporary query state; case-insensitive trimmed partial name matching and normalized phone matching (Myanmar-to-ASCII digit mapping and punctuation stripping requiring a phone-like query with at least one digit); bounded in-flow `max-h-52` scroll list displaying name prominently with phone and optional address; distinct translated empty-list and no-match states; accessible combobox/listbox ARIA attributes, ArrowUp/ArrowDown/Enter/Escape/Tab keyboard navigation, IME composition guards, `scrollIntoView` for active options, outside-pointerdown/blur dismissal, separate accessible Clear button returning focus to search, and `forceClose` support to close the list when Add New opens.
- `OB-frontend/pages/POS.tsx` — modified: integrated `CheckoutCreditPersonPicker` beside the existing Add New button in POS Checkout with `forceClose={showAddCreditPersonModal}`; updated `loadCreditPersonas` and the Add Credit Person creation handler so a newly created profile is immediately auto-selected and kept available in `creditPersonas` without duplicate IDs even if the refreshed list is delayed or unavailable; preserved optional selection for Paid and Credit orders, blacklist filtering, order/receipt payloads, and post-sale reset.
- `OB-frontend/pages/OrderEditPOS.tsx` — modified: integrated `CheckoutCreditPersonPicker` beside the existing New button in Order Edit Checkout with `forceClose={showAddCreditPersonModal}`; stored populated existing customer data in separate `initialCustomerDisplay` state passed via `selectedPersonDisplay` while keeping `creditPersonas` strictly filtered to active non-blacklisted customers so blacklisted customers never appear in replacement search results; preserved existing customer selection on search dismissal and unrelated edits, deduplicated newly added customers, included `initialCustomerDisplay` fallback for receipt generation, and preserved saving replacement IDs or `creditPersonId: null` when cleared to Walk-in.
- `OB-frontend/translations/en.ts` — modified: added `pos.searchCreditPersonPlaceholder`, `pos.noMatchingCreditPersons`, and `pos.clearCreditPerson`.
- `OB-frontend/translations/my.ts` — modified: added Myanmar translations for `pos.searchCreditPersonPlaceholder`, `pos.noMatchingCreditPersons`, and `pos.clearCreditPerson`.

## Deviations from Plan
None.

## Verification
- **Command:** `npm run build` (in `OB-frontend/`)
  - **Result:** Passed (`vite build`, 3850 modules transformed, built in 28.40s, exit code 0).
- **Command:** `npx tsc --noEmit` (in `OB-frontend/`)
  - **Result:** Zero TypeScript errors across all five created/modified files (`CheckoutCreditPersonPicker.tsx`, `POS.tsx`, `OrderEditPOS.tsx`, `en.ts`, `my.ts`). Command exited with code 1 due to 10 pre-existing TypeScript errors in unrelated files (`LeadModal.tsx`, `AddToolToProjectModal.tsx`, `ScrollToTop.tsx`, `StorefrontDetail.tsx`, `ToolInventory.tsx`).
- **Manual checks:** Not run against a live dashboard + backend API in this session (see Known Issues / Not Done).

## Known Issues / Not Done
- Live end-to-end manual UI/API verification in a running dashboard environment was not performed in this session and remains to be checked by the user/QA:
  - Searching by partial English/Myanmar names and formatted partial phone numbers using ASCII and Myanmar digits, confirming punctuation-only queries do not match all records and blacklisted people never appear in search results.
  - Distinguishing duplicate names by phone, verifying empty-list vs no-match messages, and testing long lists inside the narrow mobile checkout sheet.
  - Testing keyboard navigation (ArrowUp/ArrowDown/Enter/Escape/Tab), IME composition, touch, and mouse interactions, confirming picker keystrokes do not trigger Complete Sale or Save Changes.
  - Testing Add New + auto-select, search clearing on dismissal/reopen, optional Paid/Credit checkout payloads, and post-sale selection reset.
  - Testing Order Edit with an existing customer (including one absent from the active list / blacklisted), a Walk-in order, replacement selection, and Clear to Walk-in (`creditPersonId: null`).

## Follow-ups
- Run the manual verification checklist above in a live `OB-frontend` + `OB-backend` environment on both desktop and mobile viewports.
