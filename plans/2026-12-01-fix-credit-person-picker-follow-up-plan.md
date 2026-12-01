# Fix Credit Person Picker Keyboard Navigation and Order Edit List Loading

**Date:** 2026-12-01
**Status:** Implemented
**App(s):** dashboard

## Objective

Address two findings from the review of `OB-frontend/reports/2026-12-01-pos-credit-person-search-report.md`. Keep search result options out of the Tab sequence in both checkout screens, and preserve newly created customers when the initial Order Edit customer list arrives late.

## Files to modify

- `OB-frontend/components/Orders/CheckoutCreditPersonPicker.tsx` — correct focus behavior in the shared picker.
- `OB-frontend/pages/OrderEditPOS.tsx` — reconcile the initial list response with customers created locally while that request was pending.

## Implementation steps

1. Make each listbox result non-tabbable with `tabIndex={-1}`. Keep focus on the search input during Arrow Up/Down navigation and retain the existing active-descendant behavior. In the expanded picker, Tab and Shift+Tab should follow the normal control sequence without stopping on options. Preserve Enter, Escape, touch and pointer selection, the Clear control, and IME handling. On keyboard selection, restore focus to the collapsed picker trigger so the user can continue through checkout.
2. In Order Edit, preserve the created customer as an available profile and the auto-selected customer when a list request that started before creation returns a snapshot missing that profile. Reconcile by ID and retain only relevant locally created records missing from that response. Server entries take precedence when the response contains the same ID. Apply the existing blacklist rule to the resulting candidates, including when the server marks the same ID blacklisted. Keep the existing order's display-only customer separate from replacement results.
3. Keep selected IDs and display labels consistent across both request orderings. A failed list load must leave the locally created profile available. Clear still sends `creditPersonId: null` in Order Edit. Use the existing order and receipt paths.

## Data model and API

The fixes use the existing customer and order contracts. The change is limited to the shared picker and Order Edit screen.

## Verification

- Run `npm run build` in `OB-frontend` and record the result. Record any TypeScript diagnostics if a type check is run.
- In both checkout screens, open search with many matches. Verify Tab and Shift+Tab skip result rows, arrow keys and Enter can select a row, focus returns to the picker trigger after keyboard selection, and Escape, touch selection, and Clear still work.
- In Order Edit, control request timing so the initial customer list returns after customer creation and omits the created ID. Confirm the new person stays selected by name and phone, remains searchable, and appears once. Verify the reverse response order, a failed list request, and a response containing the same ID. Confirm that saving uses the selected ID and clearing still saves Walk-in.
- Record any manual checks that could not be performed.
