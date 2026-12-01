# Search for a Credit Person in POS Checkout and Order Edit

**Date:** 2026-12-01
**Status:** Implemented
**App(s):** dashboard

## Objective

Let users find a Credit Person quickly by name or phone in POS Checkout and Order Edit Checkout. Replace both native selectors with a shared searchable dropdown beside each screen's existing Add New action. Keep selection optional for Paid and Credit orders.

## Current behavior

`OB-frontend/pages/POS.tsx` loads Credit Persons through `fetchCreditPersonas()`, excludes blacklisted records, and stores the selection in `selectedCreditPersonId`. The order payload includes `creditPersonId` when a person is selected. The create-person modal refreshes the list and selects the created ID.

`OB-frontend/pages/OrderEditPOS.tsx` preselects the existing order's customer and uses `creditPersonId: null` to clear the association. It includes the existing customer profile in the selector when the profile is absent from the active list. The order update API validates any submitted customer ID, including the existing blacklist restriction.

## Files to create or modify

| File | Change |
| --- | --- |
| `OB-frontend/components/Orders/CheckoutCreditPersonPicker.tsx` | Create the searchable picker, local matching, and keyboard and touch interactions. |
| `OB-frontend/pages/POS.tsx` | Wire the picker to the existing list, selection, and Add New flow. |
| `OB-frontend/pages/OrderEditPOS.tsx` | Reuse the picker for the existing customer, replacements, Walk-in clearing, and the New flow. |
| `OB-frontend/translations/en.ts` | Add English search placeholder, no-match text, and clear-selection label. |
| `OB-frontend/translations/my.ts` | Add Myanmar equivalents for the new strings. |

## Implementation steps

1. Keep each checkout screen's field label and Add New action. Pass active people, the selected ID, the selection callback, and existing selected-person display data when available. Keep the committed ID controlled by each page for order and receipt behavior. Search text is temporary picker state.
2. When the picker opens, show a text field with a search icon and a name-or-phone placeholder. Show the active list for a blank query. Filter locally as the user types using case-insensitive, trimmed partial name matching and partial phone matching. For phone matching, map Myanmar digits `၀၁၂၃၄၅၆၇၈၉` to `0123456789` on both sides and strip spaces, dashes, and common phone punctuation. Require at least one digit and a phone-like query before applying phone matching. Retain original record values for display. Avoid a network request on input changes.
3. Show each person's name prominently with phone and optional address as secondary text. Keep the list within the checkout content and use a bounded scroll area so it works in the desktop dialog and mobile checkout sheet. Use distinct translated states for an empty source list and a search with no matches. Keep Add New accessible in either state.
4. Give the search field an accessible name and expose its expanded state and list relationship. Support Arrow Down and Arrow Up to move through results, Enter to select an active result, Escape to close the picker, and Tab to continue through Checkout. Avoid selecting or closing during IME composition. Keep the active option visible and handle pointer selection before any outside-click or blur dismissal. A picker keystroke must not submit the sale or save order changes.
5. When a person is selected, close results, clear the query, and show their name and phone. Let the user reopen search while keeping the current selection until a replacement is explicitly chosen or the Clear action is used. Provide a separate, accessible Clear button that removes the selected ID and returns focus to search. Dismissing the picker or closing Checkout clears temporary search state while preserving the existing selection lifecycle. Prevent the result list from remaining open behind the Add New modal.
6. Preserve both create-person flows and auto-select the created profile. Ensure the create response can supply the newly selected entry if the refreshed list is delayed or unavailable, while avoiding duplicate IDs. Preserve successful new-sale selection reset, payment-type behavior, blacklist filtering, and order and receipt payload semantics.
7. In Order Edit, preselect the existing order's customer and show populated name and phone when available, even if that customer is absent from search results. Keep display-only existing customer data separate from eligible results so a blacklisted customer cannot be picked as a replacement. Preserve the stored ID when search is dismissed or other order fields are edited. Send the selected or replacement ID when saving and `creditPersonId: null` when Clear is used to make the order Walk-in. Keep current backend validation and error handling.

## Data model and API

Reuse the existing Credit Person list, create API, and order create and update contracts. Filtering runs on the active list already loaded by each page. No backend, schema, or dependency changes are required. Scope is POS Checkout and Order Edit Checkout.

## Verification

Run `npm run build` in `OB-frontend` and record the result. If a dashboard environment is available, verify with test data in both checkout screens.

- Find a person by partial English or Myanmar name and by a formatted partial phone number using ASCII or Myanmar digits. Check that punctuation-only queries do not show every record and blacklisted people never appear in the search results.
- Distinguish two people with the same name by phone. Verify the no-results message and the empty-list state. Check a long results list and usability in the narrow mobile checkout sheet.
- Use keyboard navigation, IME composition, touch, and mouse to search, select, dismiss, and clear. Confirm the picker does not trigger Complete Sale or Save Changes and focus can advance to the remaining checkout controls.
- Add a new Credit Person and confirm the created profile is selected and appears by name and phone. Verify search is cleared when the picker closes or Checkout is reopened.
- For new Paid and Credit sales, verify optional selection. Check that selection sends `creditPersonId`, clearing omits the field, and successful checkout clears the selection.
- In Order Edit, open an order with a customer and a Walk-in order. Verify the existing selection survives reopening the picker, dismissing a search, and editing unrelated fields. Select a replacement and verify its ID is saved. Clear the selection, verify `creditPersonId: null`, and reopen the saved order to confirm the Walk-in state.
- Verify an existing customer absent from the active list remains visible when populated order data is available. Confirm that display-only customers stay out of the replacement results and existing backend validation still applies.
