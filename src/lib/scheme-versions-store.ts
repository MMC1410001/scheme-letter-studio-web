import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type TableId =
  | "value_slabs"
  | "inbill_emulsions"
  | "inbill_enamels"
  | "inbill_waterproofing"
  | "early_bird"
  | "premium"
  | "luxury"
  | "seasonal"
  | "volume_slabs";

export interface SchemeVersion {
  id: string;
  label: string; // v1, v2…
  title: string;
  regionCodes: string[]; // [] = All India master
  included: Record<string, boolean>; // regionCode -> include in letter (default true)
  createdAt: number;
  // Version-scoped row edits (currently used by in-bill tables).
  // For master version (regionCodes: []) these stay empty; edits go to the base store.
  rowPatches?: Record<string, Record<string, unknown>>;
  deletedRowIds?: string[];
  addedRows?: Array<Record<string, unknown>>;
  // Pending (un-saved) edits. Display reads committed + pending; Save promotes pending into committed
  // (non-master version) or applies them back to the base store (master version), then clears.
  pendingPatches?: Record<string, Record<string, unknown>>;
  pendingDeleted?: string[];
  pendingAdded?: Array<Record<string, unknown>>;
}

interface State {
  versionsByTable: Record<string, SchemeVersion[]>;
  activeByTable: Record<string, string>; // tableId -> activeVersionId

  ensureBaseline: (tableId: TableId, defaultTitle: string) => void;
  getActive: (tableId: TableId) => SchemeVersion | null;
  setActive: (tableId: TableId, versionId: string) => void;
  createVersion: (
    tableId: TableId,
    init: { title: string; regionCodes: string[] },
  ) => { ok: true; id: string } | { ok: false; overlap: string[] };
  updateActive: (tableId: TableId, patch: Partial<Omit<SchemeVersion, "id" | "createdAt" | "label">>) => void;
  toggleInclude: (tableId: TableId, regionCode: string, included?: boolean) => void;
  removeVersion: (tableId: TableId, versionId: string) => void;

  // Row-level version-scoped edits (in-bill)
  patchRow: (tableId: TableId, rowId: string, patch: Record<string, unknown>) => void;
  deleteRowInVersion: (tableId: TableId, rowId: string) => void;
  addRowInVersion: (tableId: TableId, row: Record<string, unknown>) => void;

  // Staged (pending) edits — used by value slabs flow + Save button.
  stagePatchRow: (tableId: TableId, rowId: string, patch: Record<string, unknown>) => void;
  stageDeleteRow: (tableId: TableId, rowId: string) => void;
  stageAddRow: (tableId: TableId, row: Record<string, unknown>) => void;
  discardPending: (tableId: TableId) => void;
  commitPending: (
    tableId: TableId,
  ) => {
    isMaster: boolean;
    patches: Record<string, Record<string, unknown>>;
    deleted: string[];
    added: Array<Record<string, unknown>>;
    count: number;
  };
  pendingCount: (tableId: TableId) => number;

  // utility: given a list of region codes, return which version (if any) owns each
  ownerVersion: (tableId: TableId, regionCode: string) => SchemeVersion | null;
  isIncluded: (tableId: TableId, regionCode: string) => boolean;
}

function nextLabel(versions: SchemeVersion[]): string {
  const nums = versions
    .map((v) => {
      const m = /^v(\d+)$/.exec(v.label);
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => n > 0);
  const n = nums.length ? Math.max(...nums) + 1 : 1;
  return `v${n}`;
}

export const useVersions = create<State>()(
  persist(
    (set, get) => ({
      versionsByTable: {},
      activeByTable: {},

      ensureBaseline: (tableId, defaultTitle) => {
        const s = get();
        if ((s.versionsByTable[tableId] ?? []).length > 0) return;
        const id = `v_${tableId}_${Date.now()}`;
        const baseline: SchemeVersion = {
          id,
          label: "v1",
          title: defaultTitle,
          regionCodes: [], // empty = All India master
          included: {},
          createdAt: Date.now(),
        };
        set({
          versionsByTable: { ...s.versionsByTable, [tableId]: [baseline] },
          activeByTable: { ...s.activeByTable, [tableId]: id },
        });
      },

      getActive: (tableId) => {
        const s = get();
        const list = s.versionsByTable[tableId] ?? [];
        const id = s.activeByTable[tableId];
        return list.find((v) => v.id === id) ?? list[0] ?? null;
      },

      setActive: (tableId, versionId) =>
        set((s) => ({ activeByTable: { ...s.activeByTable, [tableId]: versionId } })),

      createVersion: (tableId, init) => {
        const s = get();
        const list = s.versionsByTable[tableId] ?? [];
        // Overlap check: any region in init.regionCodes already owned by another version?
        const overlap: string[] = [];
        const ownership = new Map<string, string>();
        list.forEach((v) => v.regionCodes.forEach((c) => ownership.set(c, v.label)));
        init.regionCodes.forEach((c) => {
          if (ownership.has(c)) overlap.push(c);
        });
        if (overlap.length > 0) {
          return { ok: false, overlap };
        }
        const id = `v_${tableId}_${Date.now()}`;
        const v: SchemeVersion = {
          id,
          label: nextLabel(list),
          title: init.title,
          regionCodes: init.regionCodes,
          included: Object.fromEntries(init.regionCodes.map((c) => [c, true])),
          createdAt: Date.now(),
        };
        set({
          versionsByTable: { ...s.versionsByTable, [tableId]: [...list, v] },
          activeByTable: { ...s.activeByTable, [tableId]: id },
        });
        return { ok: true, id };
      },

      updateActive: (tableId, patch) =>
        set((s) => {
          const list = s.versionsByTable[tableId] ?? [];
          const id = s.activeByTable[tableId];
          if (!id) return s;
          // Overlap guard on regionCodes change
          if (patch.regionCodes) {
            const ownership = new Map<string, string>();
            list.forEach((v) => {
              if (v.id === id) return;
              v.regionCodes.forEach((c) => ownership.set(c, v.label));
            });
            const conflict = patch.regionCodes.filter((c) => ownership.has(c));
            if (conflict.length > 0) {
              // silently drop conflicting codes
              patch = { ...patch, regionCodes: patch.regionCodes.filter((c) => !ownership.has(c)) };
            }
          }
          return {
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((v) => {
                if (v.id !== id) return v;
                const next: SchemeVersion = { ...v, ...patch };
                if (patch.regionCodes) {
                  // refresh included to include new codes (default true), drop removed
                  const nextIncluded: Record<string, boolean> = {};
                  for (const c of patch.regionCodes) {
                    nextIncluded[c] = v.included[c] ?? true;
                  }
                  next.included = nextIncluded;
                }
                return next;
              }),
            },
          };
        }),

      toggleInclude: (tableId, regionCode, included) =>
        set((s) => {
          const list = s.versionsByTable[tableId] ?? [];
          const id = s.activeByTable[tableId];
          if (!id) return s;
          return {
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((v) => {
                if (v.id !== id) return v;
                const cur = v.included[regionCode] ?? true;
                const next = included === undefined ? !cur : included;
                return { ...v, included: { ...v.included, [regionCode]: next } };
              }),
            },
          };
        }),

      removeVersion: (tableId, versionId) =>
        set((s) => {
          const list = (s.versionsByTable[tableId] ?? []).filter((v) => v.id !== versionId);
          const activeId = s.activeByTable[tableId];
          return {
            versionsByTable: { ...s.versionsByTable, [tableId]: list },
            activeByTable: {
              ...s.activeByTable,
              [tableId]: activeId === versionId ? list[0]?.id ?? "" : activeId,
            },
          };
        }),

      patchRow: (tableId, rowId, patch) =>
        set((s) => {
          const list = s.versionsByTable[tableId] ?? [];
          const id = s.activeByTable[tableId];
          if (!id) return s;
          return {
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((v) => {
                if (v.id !== id) return v;
                const cur = v.rowPatches?.[rowId] ?? {};
                return {
                  ...v,
                  rowPatches: { ...(v.rowPatches ?? {}), [rowId]: { ...cur, ...patch } },
                };
              }),
            },
          };
        }),

      deleteRowInVersion: (tableId, rowId) =>
        set((s) => {
          const list = s.versionsByTable[tableId] ?? [];
          const id = s.activeByTable[tableId];
          if (!id) return s;
          return {
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((v) => {
                if (v.id !== id) return v;
                // If it's an added row in this version, just drop it from addedRows.
                const added = v.addedRows ?? [];
                const isAdded = added.some((r) => (r as { id?: string }).id === rowId);
                if (isAdded) {
                  return { ...v, addedRows: added.filter((r) => (r as { id?: string }).id !== rowId) };
                }
                const deleted = v.deletedRowIds ?? [];
                if (deleted.includes(rowId)) return v;
                return { ...v, deletedRowIds: [...deleted, rowId] };
              }),
            },
          };
        }),

      addRowInVersion: (tableId, row) =>
        set((s) => {
          const list = s.versionsByTable[tableId] ?? [];
          const id = s.activeByTable[tableId];
          if (!id) return s;
          return {
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((v) =>
                v.id !== id ? v : { ...v, addedRows: [...(v.addedRows ?? []), row] },
              ),
            },
          };
        }),

      ownerVersion: (tableId, regionCode) => {
        const list = get().versionsByTable[tableId] ?? [];
        return list.find((v) => v.regionCodes.includes(regionCode)) ?? null;
      },

      stagePatchRow: (tableId, rowId, patch) =>
        set((s) => {
          const list = s.versionsByTable[tableId] ?? [];
          const id = s.activeByTable[tableId];
          if (!id) return s;
          return {
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((v) => {
                if (v.id !== id) return v;
                const added = v.pendingAdded ?? [];
                const inAdded = added.some((r) => (r as { id?: string }).id === rowId);
                if (inAdded) {
                  return {
                    ...v,
                    pendingAdded: added.map((r) =>
                      (r as { id?: string }).id === rowId ? { ...r, ...patch } : r,
                    ),
                  };
                }
                const cur = v.pendingPatches?.[rowId] ?? {};
                return {
                  ...v,
                  pendingPatches: { ...(v.pendingPatches ?? {}), [rowId]: { ...cur, ...patch } },
                };
              }),
            },
          };
        }),

      stageDeleteRow: (tableId, rowId) =>
        set((s) => {
          const list = s.versionsByTable[tableId] ?? [];
          const id = s.activeByTable[tableId];
          if (!id) return s;
          return {
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((v) => {
                if (v.id !== id) return v;
                const added = v.pendingAdded ?? [];
                const isPendingAdded = added.some((r) => (r as { id?: string }).id === rowId);
                if (isPendingAdded) {
                  return { ...v, pendingAdded: added.filter((r) => (r as { id?: string }).id !== rowId) };
                }
                const deleted = v.pendingDeleted ?? [];
                if (deleted.includes(rowId)) return v;
                return { ...v, pendingDeleted: [...deleted, rowId] };
              }),
            },
          };
        }),

      stageAddRow: (tableId, row) =>
        set((s) => {
          const list = s.versionsByTable[tableId] ?? [];
          const id = s.activeByTable[tableId];
          if (!id) return s;
          return {
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((v) =>
                v.id !== id ? v : { ...v, pendingAdded: [...(v.pendingAdded ?? []), row] },
              ),
            },
          };
        }),

      discardPending: (tableId) =>
        set((s) => {
          const list = s.versionsByTable[tableId] ?? [];
          const id = s.activeByTable[tableId];
          if (!id) return s;
          return {
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((v) =>
                v.id !== id
                  ? v
                  : { ...v, pendingPatches: {}, pendingDeleted: [], pendingAdded: [] },
              ),
            },
          };
        }),

      commitPending: (tableId) => {
        const s = get();
        const list = s.versionsByTable[tableId] ?? [];
        const id = s.activeByTable[tableId];
        const v = list.find((x) => x.id === id);
        if (!v) return { isMaster: true, patches: {}, deleted: [], added: [], count: 0 };
        const patches = v.pendingPatches ?? {};
        const deleted = v.pendingDeleted ?? [];
        const added = v.pendingAdded ?? [];
        const count =
          Object.keys(patches).length + deleted.length + added.length;
        const isMaster = v.regionCodes.length === 0;
        if (!isMaster) {
          // Merge pending into committed for non-master version
          const mergedPatches: Record<string, Record<string, unknown>> = { ...(v.rowPatches ?? {}) };
          for (const [rid, patch] of Object.entries(patches)) {
            mergedPatches[rid] = { ...(mergedPatches[rid] ?? {}), ...patch };
          }
          const mergedDeleted = Array.from(new Set([...(v.deletedRowIds ?? []), ...deleted]));
          const mergedAdded = [...(v.addedRows ?? []), ...added];
          set({
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((x) =>
                x.id !== id
                  ? x
                  : {
                      ...x,
                      rowPatches: mergedPatches,
                      deletedRowIds: mergedDeleted,
                      addedRows: mergedAdded,
                      pendingPatches: {},
                      pendingDeleted: [],
                      pendingAdded: [],
                    },
              ),
            },
          });
        } else {
          // Master: caller applies to base store, just clear pending here
          set({
            versionsByTable: {
              ...s.versionsByTable,
              [tableId]: list.map((x) =>
                x.id !== id
                  ? x
                  : { ...x, pendingPatches: {}, pendingDeleted: [], pendingAdded: [] },
              ),
            },
          });
        }
        return { isMaster, patches, deleted, added, count };
      },

      pendingCount: (tableId) => {
        const s = get();
        const list = s.versionsByTable[tableId] ?? [];
        const id = s.activeByTable[tableId];
        const v = list.find((x) => x.id === id);
        if (!v) return 0;
        return (
          Object.keys(v.pendingPatches ?? {}).length +
          (v.pendingDeleted?.length ?? 0) +
          (v.pendingAdded?.length ?? 0)
        );
      },

      isIncluded: (tableId, regionCode) => {
        const owner = get().ownerVersion(tableId, regionCode);
        // No owner = falls back to All India master, which is always included.
        if (!owner) return true;
        return owner.included[regionCode] ?? true;
      },
    }),
    {
      name: "scheme-versions-v1",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
