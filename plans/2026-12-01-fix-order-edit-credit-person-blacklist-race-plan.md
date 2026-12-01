# Preserve Credit Person Blacklist Decisions in Order Edit

**Date:** 2026-12-01
**Status:** Implemented
**App(s):** dashboard

## Objective

Fix the remaining finding from the review of `OB-frontend/reports/2026-12-01-fix-credit-person-picker-follow-up-report.md`. If the customer-list response already reports an ID as blacklisted, a later Add New create response must leave that ID out of Order Edit search results.

## File to modify

- `OB-frontend/pages/OrderEditPOS.tsx` — retain authoritative blacklist information from the incoming list and use it when reconciling a create response.

## Implementation steps

1. For the current Order Edit load, retain the blacklisted IDs from each successful full customer-list response before filtering search results. Reset that tracking with the existing per-order customer reconciliation state. Keep the tracking scoped to the current order load so a stale response cannot apply blacklist information to a different order.
2. In the Add New success path, check the created record and the remembered list decision for its ID before adding it to local reconciliation state, inserting it into search results, or auto-selecting it. If the ID is already known to be blocked, leave the current selection as it is and make clear that the created profile cannot be selected. Reuse existing notification and translation patterns.
3. When the list arrives after the create response, continue to filter blacklisted IDs from candidate results. Keep existing-order customer display and current server save validation. Preserve deduplication, the existing auto-select flow for eligible profiles, and retention of eligible new profiles when the list fails or omits them.

## API and data model

Reuse the current Credit Person and order contracts. The fix is limited to Order Edit.

## Verification

- Run `npm run build` in `OB-frontend`.
- Mock the list returning a blacklisted ID first, then original create success returning the same ID as active. Confirm the ID stays out of candidates and the create callback leaves the previous selection in place.
- Reverse the response order and verify the eventual list excludes the blocked ID. Check that an active matching server entry appears once, and a newly created active profile stays available if the list omits it or fails.
- Verify the existing-order customer display, Walk-in clearing, and eligible Add New auto-selection. Record checks performed and any unavailable environments.
