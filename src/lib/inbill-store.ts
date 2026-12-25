import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  DEFAULT_INBILL_PERIOD,
  SEED_ROWS,
  BLOCKS,
  REGIONS,
  getInBillPeriods,
  getInBillValue,
  type InBillRow,
  type ChangeRecord,
  type Region,
} from "./inbill-data";

export interface SchemeImage {
  id: string;
  name: string;
  dataUrl: string;
  regionCodes: string[]; // empty = All India (Master)
}

interface Letter {
  id: string;
  cycle: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  rows: InBillRow[];
  updatedAt: string;
}

interface State {
  letters: Letter[];
  activeLetterId: string;
  changes: ChangeRecord[];
  selectedRowId: string | null;
  activeBlockId: string;
  editingRowId: string | null;
  breakdownRowId: string | null;
  breakdownProductId: string | null;
  cloningLetterId: string | null;
  selectedRegionCodes: string[];
  emailDispatchOpen: boolean;
  groupOrder: string[];
  customRegions: Region[];
  schemeImages: SchemeImage[];

  // Actions
  setActiveLetter: (id: string) => void;
  setCloningLetter: (id: string | null) => void;
  setEmailDispatchOpen: (open: boolean) => void;
  cloneLetter: (id: string) => void;
  updateRow: (rowId: string, patch: Partial<InBillRow>, reason?: string) => void;
  updateCell: (rowId: string, field: keyof InBillRow, value: any) => void;
  addRow: (blockId: string) => void;
  deleteRow: (rowId: string) => void;
  selectRow: (id: string | null) => void;
  setBlock: (id: string) => void;
  setRegions: (codes: string[]) => void;
  openEditor: (id: string | null) => void;
  openBreakdown: (id: string | null, productId?: string | null) => void;
  revertChange: (changeId: string) => void;
  clearAllChanges: () => void;
  setGroupOrder: (order: string[]) => void;
  moveGroup: (from: number, to: number) => void;
  addRegion: (name: string, zone: string) => void;
  addDepot: (name: string, parentRegionCode: string) => void;
  addSchemeImage: (img: Omit<SchemeImage, "id">) => void;
  removeSchemeImage: (id: string) => void;
  setSchemeImageRegions: (id: string, regionCodes: string[]) => void;
}

const CURRENT_USER = { name: "Aarav S.", role: "HO_MAKER" };

const INITIAL_LETTER: Letter = {
  id: "l_april_2026",
  cycle: "April 2026",
  status: "DRAFT",
  rows: SEED_ROWS,
  updatedAt: new Date().toISOString(),
};

// Persisting demo depot so reviewers always see at least one depot example.
const SEED_CUSTOM_REGIONS: Region[] = [
  { code: "D_KOL_NORTH", name: "Kolkata North Depot", zone: "EAST ZONE", parentRegionCode: "KOL" },
];

export const useScheme = create<State>()(
  persist(
    (set) => ({
  letters: [INITIAL_LETTER],
  activeLetterId: INITIAL_LETTER.id,
  changes: [],
  selectedRowId: null,
  activeBlockId: "01_emulsions",
  editingRowId: null,
  breakdownRowId: null,
  breakdownProductId: null,
  cloningLetterId: null,
  selectedRegionCodes: [],
  emailDispatchOpen: false,
  groupOrder: Array.from(new Set(BLOCKS.map((b) => b.group))),
  customRegions: SEED_CUSTOM_REGIONS,
  schemeImages: [],

  setActiveLetter: (id) => set({ activeLetterId: id, changes: [] }),
  setCloningLetter: (id) => set({ cloningLetterId: id }),
  setEmailDispatchOpen: (open) => set({ emailDispatchOpen: open }),

  cloneLetter: (id) =>
    set((s) => {
      const source = s.letters.find((l) => l.id === id);
      if (!source) return s;

      const [month, year] = source.cycle.split(" ");
      const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const nextMonthIdx = (months.indexOf(month) + 1) % 12;
      const nextYear = nextMonthIdx === 0 ? parseInt(year) + 1 : year;
      const nextCycle = `${months[nextMonthIdx]} ${nextYear}`;

      const newLetter: Letter = {
        ...source,
        id: `l_${Date.now()}`,
        cycle: nextCycle,
        status: "DRAFT",
        updatedAt: new Date().toISOString(),
        rows: source.rows.map(r => ({
          ...r,
          billingFrequency: undefined,
          inbillPeriods: [DEFAULT_INBILL_PERIOD],
          periodValues: { [DEFAULT_INBILL_PERIOD.id]: r.p1_10 ?? 0 },
        })),
      };

      return {
        letters: [newLetter, ...s.letters],
        activeLetterId: newLetter.id,
        changes: [],
      };
    }),

  openEditor: (id) => set({ editingRowId: id, selectedRowId: id ?? null }),
  openBreakdown: (id, productId = null) => set({ breakdownRowId: id, breakdownProductId: productId, selectedRowId: id ?? null }),

  updateCell: (rowId, field, value) => {
    // Helper to call updateRow
    const patch = { [field]: value };
    // @ts-ignore - we'll rely on the zustand set function inside updateRow
    useScheme.getState().updateRow(rowId, patch);
  },

  updateRow: (rowId, patch, reason) =>
    set((s) => {
      const letter = s.letters.find((l) => l.id === s.activeLetterId);
      if (!letter) return s;
      
      const row = letter.rows.find((r) => r.id === rowId);
      if (!row) return s;

      const ts = new Date().toISOString();
      const newChanges: ChangeRecord[] = [];
      (Object.keys(patch) as (keyof InBillRow)[]).forEach((field) => {
        const oldValue = row[field];
        const newValue = patch[field];
        if (JSON.stringify(oldValue) === JSON.stringify(newValue)) return;
        
        newChanges.push({
          id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          rowId,
          blockId: row.blockId,
          field: String(field),
          oldValue,
          newValue,
          changedBy: CURRENT_USER,
          changeType: "EDIT",
          timestamp: ts,
          reason,
        });
      });

      if (newChanges.length === 0) return s;

      return {
        letters: s.letters.map(l => 
          l.id === s.activeLetterId 
            ? { ...l, rows: l.rows.map(r => r.id === rowId ? { ...r, ...patch } : r), updatedAt: ts }
            : l
        ),
        changes: [...newChanges.reverse(), ...s.changes],
      };
    }),

  addRow: (blockId) =>
    set((s) => {
      const id = `r_${Date.now()}`;
      const newRow: InBillRow = {
        id,
        blockId,
        category: "Luxury Emulsions",
        subtype: "Interior",
        product: "New Product",
        inbillPeriods: [DEFAULT_INBILL_PERIOD],
        periodValues: { [DEFAULT_INBILL_PERIOD.id]: 0 },
        p1_10: 0,
        p11_20: 0,
        p21_30: 0,
        regionScope: "ALL_28",
        regionData: {},
      };
      
      return {
        letters: s.letters.map(l => 
          l.id === s.activeLetterId 
            ? { ...l, rows: [...l.rows, newRow], updatedAt: new Date().toISOString() }
            : l
        ),
        selectedRowId: id,
        editingRowId: id // Automatically open editor
      };
    }),

  deleteRow: (rowId) =>
    set((s) => ({
      letters: s.letters.map(l => 
        l.id === s.activeLetterId 
          ? { ...l, rows: l.rows.filter(r => r.id !== rowId), updatedAt: new Date().toISOString() }
          : l
      ),
      selectedRowId: s.selectedRowId === rowId ? null : s.selectedRowId,
    })),

  selectRow: (id) => set({ selectedRowId: id }),
  setBlock: (id) => set({ activeBlockId: id }),
  setRegions: (codes) => set({ selectedRegionCodes: codes }),

  revertChange: (changeId) =>
    set((s) => {
      const ch = s.changes.find((c) => c.id === changeId);
      if (!ch) return s;
      
      return {
        letters: s.letters.map(l => 
          l.id === s.activeLetterId 
            ? { ...l, rows: l.rows.map(r => r.id === ch.rowId ? { ...r, [ch.field]: ch.oldValue as never } : r) }
            : l
        ),
        changes: s.changes.filter((c) => c.id !== changeId),
      };
    }),

  clearAllChanges: () => set({ changes: [] }),

  setGroupOrder: (order) => set({ groupOrder: order }),
  moveGroup: (from, to) =>
    set((s) => {
      const next = [...s.groupOrder];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return { groupOrder: next };
    }),

  addRegion: (name, zone) =>
    set((s) => {
      const code = `R_${Date.now().toString(36).toUpperCase()}`;
      const newRegion: Region = { code, name, zone };
      const allRegions = [...REGIONS, ...s.customRegions];
      const source = allRegions.find((r) => r.zone === zone);
      const ts = new Date().toISOString();
      const letters = s.letters.map((l) => {
        if (l.id !== s.activeLetterId) return l;
        const rows = l.rows.map((row) => {
          const src = source ? row.regionData[source.code] : undefined;
          const copied = src
            ? { ...src }
            : Object.fromEntries(getInBillPeriods(row).map((p) => [p.id, getInBillValue(row, p.id)]));
          return { ...row, regionData: { ...row.regionData, [code]: copied } };
        });
        return { ...l, rows, updatedAt: ts };
      });
      return {
        customRegions: [...s.customRegions, newRegion],
        letters,
      };
    }),

  addDepot: (name, parentRegionCode) =>
    set((s) => {
      const allRegions = [...REGIONS, ...s.customRegions];
      const parent = allRegions.find((r) => r.code === parentRegionCode);
      if (!parent) return s;
      const code = `D_${Date.now().toString(36).toUpperCase()}`;
      const newDepot: Region = { code, name, zone: parent.zone, parentRegionCode: parent.code };
      return {
        customRegions: [...s.customRegions, newDepot],
      };
    }),

  addSchemeImage: (img) =>
    set((s) => {
      const id = `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const ch: ChangeRecord = {
        id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        rowId: id,
        blockId: "70_images",
        field: "image",
        oldValue: null,
        newValue: { name: img.name, regionCodes: img.regionCodes ?? [] },
        changedBy: CURRENT_USER,
        changeType: "CREATE",
        timestamp: new Date().toISOString(),
        reason: `Uploaded ${img.name}`,
      };
      return {
        schemeImages: [...s.schemeImages, { ...img, id }],
        changes: [ch, ...s.changes],
      };
    }),

  removeSchemeImage: (id) =>
    set((s) => {
      const img = s.schemeImages.find((i) => i.id === id);
      if (!img) return s;
      const ch: ChangeRecord = {
        id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        rowId: id,
        blockId: "70_images",
        field: "image",
        oldValue: { name: img.name, regionCodes: img.regionCodes },
        newValue: null,
        changedBy: CURRENT_USER,
        changeType: "DELETE",
        timestamp: new Date().toISOString(),
        reason: `Removed ${img.name}`,
      };
      return {
        schemeImages: s.schemeImages.filter((i) => i.id !== id),
        changes: [ch, ...s.changes],
      };
    }),

  setSchemeImageRegions: (id, regionCodes) =>
    set((s) => {
      const img = s.schemeImages.find((i) => i.id === id);
      if (!img) return s;
      if (JSON.stringify(img.regionCodes) === JSON.stringify(regionCodes)) return s;
      const ch: ChangeRecord = {
        id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        rowId: id,
        blockId: "70_images",
        field: "image:regions",
        oldValue: img.regionCodes,
        newValue: regionCodes,
        changedBy: CURRENT_USER,
        changeType: "EDIT",
        timestamp: new Date().toISOString(),
        reason: `Region scope changed for ${img.name}`,
      };
      return {
        schemeImages: s.schemeImages.map((i) => (i.id === id ? { ...i, regionCodes } : i)),
        changes: [ch, ...s.changes],
      };
    }),
    }),
    {
      name: "inbill-store-v1",
      storage: createJSONStorage(() => localStorage),
      // Only persist things that should survive a reload — not transient UI state.
      partialize: (s) => ({
        customRegions: s.customRegions,
        letters: s.letters,
        activeLetterId: s.activeLetterId,
        changes: s.changes,
        schemeImages: s.schemeImages,
        groupOrder: s.groupOrder,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        // Ensure the seed depot is always present even after rehydrating older state.
        const customRegions = p.customRegions ?? current.customRegions;
        const hasSeed = customRegions.some((r) => r.code === "D_KOL_NORTH");
        return {
          ...current,
          ...p,
          customRegions: hasSeed ? customRegions : [...SEED_CUSTOM_REGIONS, ...customRegions],
        } as State;
      },
    }
  )
);