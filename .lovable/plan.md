## Goal

Apply the same version + region-filter system that's already live on **Value Slabs** and the **In-Bill scheme tables** to the remaining scheme panels: **Early Bird**, **Volume Slabs**, **Seasonal**, **Premium**, **Luxury**.

Every edit made inside a non-master version stays scoped to that version only — the master baseline never changes until those edits are saved on the master version.

## Scope per panel

For each of the four panels, add at the top:

- `VersionBar` (same component already used elsewhere) wired to the panel's `TableId`:
  - Early Bird → `early_bird`
  - Volume Slabs → `volume_slabs`
  - Seasonal → `seasonal`
  - Premium → `premium`
  - Luxury → `luxury`
- Version dropdown, title, `+ New version`, scope (region multiselect), per-region include checkboxes, Save / Discard — all already implemented in `VersionBar`.

## Edit-routing rules (uniform across panels)

When the active version is **master** (no region codes):
- Edits go straight to the existing base store (`useExtraSchemes` / `useScheme`) exactly as today. No behavior change.

When the active version is **non-master**:
- Every edit is staged via `useVersions.stagePatchRow / stageDeleteRow / stageAddRow` against that table's version.
- The panel renders an **overlay**: it reads `activeVersion.rowPatches + pendingPatches`, `deletedRowIds + pendingDeleted`, `addedRows + pendingAdded` on top of the base data, and shows the merged result.
- The base store is **not** touched until the user clicks Save while on master. Switching versions instantly reverts the visible values.
- "Region filter" (already on each panel) only narrows what's shown. Edits in a non-master version apply to that version's scope regardless of the current filter.
- If the current region filter is fully outside the active version's scope, the panel shows the master baseline (read-only banner: "This region is not part of {vN}").

## Per-panel value shapes (what gets patched)

- **Early Bird**: each block (`dateRange`, `slabs[]` with `min`, `max`, `value`) is a "row" keyed by block id. Slab-level edits flatten into the block patch (`slabPatches: { [slabId]: { min?, max?, value? } }`). Add/Delete block uses `stageAddRow / stageDeleteRow`.
- **Volume Slabs**: each (component, subcomponent, slab) combination is a row. Patch shape: `{ min?, max?, value? }`. Add/Delete slab uses staged add/delete.
- **Seasonal**: each period row (`from`, `to`, `value`) keyed by period id. Patch: `{ from?, to?, value? }`.
- **Premium / Luxury**: each product row. Patch: `{ product?, slabs? }`.

All four panels reuse the same `useVersions` store entries already defined for these `TableId`s — no store changes needed.

## Files to change

```
src/components/inbill/EarlyBirdPanel.tsx       add VersionBar + overlay/staging wrapper
src/components/inbill/VolumeSlabsPanel.tsx     same
src/components/inbill/SeasonalPanel.tsx        same
src/components/inbill/PremiumLuxuryPanel.tsx   same (two TableIds: premium, luxury)
```

No changes to `scheme-versions-store.ts`, `VersionBar.tsx`, or the base stores. No changes to routes.

## What's intentionally NOT in this change

- Letter / email rendering consolidation per version (the plan calls for it later — out of scope here).
- Removing drill-in routes (`/inbill/early/$blockId`, etc.) — left in place for now; the inline editor just becomes the primary path.
- Cross-version delta consolidation in `LiveDelta` (the version Save already records a summary record via `VersionBar.onSave`).

## Technical notes

- Reuse the `SchemeGrid` pattern as the reference implementation for overlay merge + write routing (already debugged through the previous turns).
- Pending row ids for new rows use `Date.now()`-based ids so they survive across the staged → committed transition.
- For each panel, build the merged "effective rows" inside a `useMemo` that depends on `baseData`, `activeVersion.rowPatches`, `pendingPatches`, deleted sets, and added sets — same shape as `SchemeGrid`'s `rows` memo.
- Write helpers (`writeRow`, `writeCell`, `onDelete`, `onAdd`) branch on `isMasterVersion || !overlayApplies` to pick base-store vs `stagePatchRow`.

## Order of work

1. Early Bird (most complex — block + slab nesting, dates, ranges).
2. Volume Slabs (deeply nested, but value shape is simple).
3. Seasonal (simplest — flat period list).
4. Premium / Luxury (two tables sharing one panel; add a `tableId` prop or branch by `kind`).
5. Manual QA pass on each panel: create v2 for 2 regions, edit values, switch back to master → master unchanged; switch back to v2 → edits visible.
