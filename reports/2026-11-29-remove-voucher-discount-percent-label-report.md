# Report: Remove Percentage from Discount Label in Voucher Print

**Date:** 2026-11-29
**Plan:** None (user explicitly requested direct implementation without a plan)
**Prompt:** Direct user request (`(1) label % ဖြုတ်တာပဲ လုပ်`)
**Status:** Implemented

## Summary
Removed the `({receiptData.discountPercent}%)` suffix from the discount row label in `VoucherContent.tsx` so that both the thermal receipt layout and the A4/A5 invoice print layout display only `Discount`. Discount calculation logic was intentionally left untouched per the user's explicit scope choice.

## Files Changed
- `OB-frontend/components/Print/VoucherContent.tsx` — modified lines 133 (thermal layout) and 498 (A4/A5 layout) to render `Discount` instead of `Discount ({receiptData.discountPercent}%)`.

## Deviations from Plan
- No pre-existing plan file (user explicitly opted to proceed directly with label-only change).

## Verification
- `cd OB-frontend; npm run build` — **Passed** (exit code 0, `vite build` succeeded in 14.29s, 3849 modules transformed).
- `cd OB-frontend; git diff components/Print/VoucherContent.tsx` — Verified only the two expected label lines changed.

## Known Issues / Not Done
- Discount amount rounding mismatch (e.g., `POS.tsx` passing rounded `discountPercent` which causes `VoucherContent.tsx` to recalculate `subtotal * discountPercent / 100` instead of using the exact discount amount) was intentionally not changed per user instruction.
- Manual browser visual verification was not run in this session.

## Follow-ups
- If needed later, create a plan via Claude Code to pass `discountAmount` directly to `VoucherContent.tsx` so printed discount amounts always match the exact order discount.
