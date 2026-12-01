# Report: Preserve Credit Person Blacklist Decisions in Order Edit

**Date:** 2026-12-01
**Plan:** `OB-frontend/plans/2026-12-01-fix-order-edit-credit-person-blacklist-race-plan.md`
**Prompt:** `OB-frontend/prompts/2026-12-01-fix-order-edit-credit-person-blacklist-race-prompt.md`
**Status:** Implemented

## Summary
Fixed the Order Edit Credit Person blacklist race condition in `OB-frontend/pages/OrderEditPOS.tsx`. Added per-order-load version scoping (`orderLoadVersionRef`) and authoritative blacklist ID tracking (`blacklistedCreditPersonIdsRef`) populated from each full successful `fetchCreditPersonas()` response before filtering candidates, and checked both `createdPersona.blacklist` and the remembered blacklist set in `handleAddNewCustomer` so a late create response cannot reinsert or auto-select a blacklisted ID.

## Files Changed
- `OB-frontend/pages/OrderEditPOS.tsx` — modified:
  - Added `blacklistedCreditPersonIdsRef` and `orderLoadVersionRef`, resetting both along with `locallyCreatedCreditPersonasRef` on each `loadOrderAndDependencies` call.
  - Scoped `fetchCreditPersonas()` resolution to the active `loadVersion`, stored all blacklisted IDs from the full server payload before filtering active candidates, and continued filtering blacklisted IDs out of both server and locally created candidates when the list arrives after creation.
  - Scoped `handleAddNewCustomer` to the active `orderLoadVersionRef` and checked `Boolean(createdPersona.blacklist) || blacklistedCreditPersonIdsRef.current.has(createdPersona._id)` before updating `locallyCreatedCreditPersonasRef`, `creditPersonas`, or `selectedCreditPersonId`. When blocked, preserves the previous selection, closes/resets the Add New modal, and displays a localized error toast (`toast.error`).
  - Preserved eligible Add New auto-selection, deduplication, late/omitted/failed list retention for active created profiles, display-only existing customer rendering, and Walk-in (`creditPersonId: null`) clearing.

## Deviations from Plan
None.

## Verification
- **Command:** `npm run build` (in `OB-frontend/`)
  - **Result:** Passed (`vite build`, 3850 modules transformed, built in 38.42s, exit code 0).
- **Command:** `npx tsc --noEmit` (in `OB-frontend/`)
  - **Result:** Zero TypeScript errors in `OB-frontend/pages/OrderEditPOS.tsx`. Command exited with code 1 due to 10 pre-existing TypeScript errors in unrelated files (`LeadModal.tsx`, `AddToolToProjectModal.tsx`, `ScrollToTop.tsx`, `StorefrontDetail.tsx`, `ToolInventory.tsx`).
- **Manual checks:** Not run against a live dashboard + mocked/delayed backend API in this session (see Known Issues / Not Done).

## Known Issues / Not Done
- Live mocked-timing browser verification was not performed in this session and remains to be checked:
  - Mocking `fetchCreditPersonas()` returning an ID as blacklisted first, followed by `createCreditPersona()` returning the same ID as active, confirming the ID stays out of candidates, the previous selection remains intact, and the error toast is shown.
  - Reversing the response order so `createCreditPersona()` resolves active first and `fetchCreditPersonas()` later returns the ID as blacklisted, confirming the eventual list excludes the blocked ID.
  - Confirming an active matching server entry appears once, a newly created active profile stays available when the list omits it or fails, and existing-order customer display, Walk-in clearing (`creditPersonId: null`), and eligible Add New auto-selection remain intact.

## Follow-ups
- Run the two response-order timing checks and regression cases above in a live `OB-frontend` session with network throttling/mocking.
