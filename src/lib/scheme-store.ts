import { create } from "zustand";
import {
  SEED_SLABS,
  SEED_EXTRA_SLABS,
  type ValueSlab,
  type RegionExtraSlab,
  type ChangeRecord,
  type SlabTableId,
  formatGSRRange,
  formatSlabValue,
} from "./scheme-data";

const CURRENT_USER = { name: "Aarav S.", role: "HO_MAKER" };

interface State {
  cycle: string;
  status: "DRAFT" | "PUBLISHED";
  slabs: ValueSlab[];
  extraSlabs: RegionExtraSlab[]; // region-only extra rows
  excludedSlabs: Record<string, string[]>; // regionCode -> excluded master slab ids
  changes: ChangeRecord[];
  activeSectionId: string;
  selectedRegionCodes: string[];

  setSection: (id: string) => void;
  setRegions: (codes: string[]) => void;

  updateSlabValue: (slabId: string, value: number) => void;
  updateSlabRange: (slabId: string, gsrFrom: number, gsrTo: number | null) => void;
  addSlab: (tableId: SlabTableId) => void;
  deleteSlab: (slabId: string) => void;
  duplicateSlab: (slabId: string) => void;

  overrideRegionValue: (slabId: string, regionCode: string, value: number | null) => void;

  addExtraSlab: (tableId: SlabTableId, regionCode: string) => void;
  updateExtraSlab: (id: string, patch: Partial<RegionExtraSlab>) => void;
  deleteExtraSlab: (id: string) => void;

  hideSlabForRegion: (slabId: string, regionCode: string) => void;
  unhideSlabForRegion: (slabId: string, regionCode: string) => void;

  revertChange: (id: string) => void;
  clearAllChanges: () => void;
}

const ts = () => new Date().toISOString();
const cid = () => `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

function slabLabel(s: ValueSlab | RegionExtraSlab): string {
  return formatGSRRange(s.gsrFrom, s.gsrTo);
}

export const useScheme = create<State>((set, get) => ({
  cycle: "April 2026",
  status: "DRAFT",
  slabs: SEED_SLABS,
  extraSlabs: SEED_EXTRA_SLABS,
  excludedSlabs: {},
  changes: [],
  activeSectionId: "value_slabs",
  selectedRegionCodes: [],

  setSection: (id) => set({ activeSectionId: id }),
  setRegions: (codes) => set({ selectedRegionCodes: codes }),

  updateSlabValue: (slabId, value) =>
    set((s) => {
      const slab = s.slabs.find((x) => x.id === slabId);
      if (!slab || slab.value === value) return s;
      const ch: ChangeRecord = {
        id: cid(),
        slabId,
        tableId: slab.tableId,
        field: "value",
        oldValue: slab.value,
        newValue: value,
        changedBy: CURRENT_USER,
        changeType: "EDIT",
        timestamp: ts(),
        label: `Value Slabs / ${slabLabel(slab)} — Master: ${formatSlabValue(slab.value, slab.unit)} → ${formatSlabValue(value, slab.unit)}`,
      };
      return {
        slabs: s.slabs.map((x) => (x.id === slabId ? { ...x, value } : x)),
        changes: [ch, ...s.changes],
      };
    }),

  updateSlabRange: (slabId, gsrFrom, gsrTo) =>
    set((s) => {
      const slab = s.slabs.find((x) => x.id === slabId);
      if (!slab) return s;
      if (slab.gsrFrom === gsrFrom && slab.gsrTo === gsrTo) return s;
      const ch: ChangeRecord = {
        id: cid(),
        slabId,
        tableId: slab.tableId,
        field: "range",
        oldValue: `${slab.gsrFrom}-${slab.gsrTo ?? "∞"}`,
        newValue: `${gsrFrom}-${gsrTo ?? "∞"}`,
        changedBy: CURRENT_USER,
        changeType: "EDIT",
        timestamp: ts(),
        label: `Value Slabs — slab range ${slabLabel(slab)} → ${formatGSRRange(gsrFrom, gsrTo)}`,
      };
      return {
        slabs: s.slabs.map((x) => (x.id === slabId ? { ...x, gsrFrom, gsrTo } : x)),
        changes: [ch, ...s.changes],
      };
    }),

  addSlab: (tableId) =>
    set((s) => {
      const inTable = s.slabs.filter((x) => x.tableId === tableId);
      const lastOrder = Math.max(0, ...inTable.map((x) => x.order));
      const id = `s_${Date.now()}`;
      const unit = tableId === "gsr_to_cn_rupees" ? "RUPEES" : "PERCENT";
      const slab: ValueSlab = {
        id,
        tableId,
        order: lastOrder + 1,
        gsrFrom: 0,
        gsrTo: 0,
        value: 0,
        unit,
        regionData: {},
      };
      const ch: ChangeRecord = {
        id: cid(),
        slabId: id,
        tableId,
        field: "row",
        oldValue: null,
        newValue: id,
        changedBy: CURRENT_USER,
        changeType: "CREATE",
        timestamp: ts(),
        label: `Value Slabs / ${tableId === "gsr_to_cn_rupees" ? "CN ₹" : "CN %"} — added new slab`,
      };
      return { slabs: [...s.slabs, slab], changes: [ch, ...s.changes] };
    }),

  deleteSlab: (slabId) =>
    set((s) => {
      const slab = s.slabs.find((x) => x.id === slabId);
      if (!slab) return s;
      const ch: ChangeRecord = {
        id: cid(),
        slabId,
        tableId: slab.tableId,
        field: "row",
        oldValue: slab,
        newValue: null,
        changedBy: CURRENT_USER,
        changeType: "DELETE",
        timestamp: ts(),
        label: `Value Slabs / ${slabLabel(slab)} — deleted`,
      };
      return { slabs: s.slabs.filter((x) => x.id !== slabId), changes: [ch, ...s.changes] };
    }),

  duplicateSlab: (slabId) =>
    set((s) => {
      const slab = s.slabs.find((x) => x.id === slabId);
      if (!slab) return s;
      const id = `s_${Date.now()}`;
      const copy: ValueSlab = { ...slab, id, order: slab.order + 0.5, regionData: {} };
      return { slabs: [...s.slabs, copy].sort((a, b) => a.tableId.localeCompare(b.tableId) || a.order - b.order) };
    }),

  overrideRegionValue: (slabId, regionCode, value) =>
    set((s) => {
      const slab = s.slabs.find((x) => x.id === slabId);
      if (!slab) return s;
      const oldVal = slab.regionData[regionCode]?.value;
      const newRegionData = { ...slab.regionData };
      if (value === null) {
        delete newRegionData[regionCode];
      } else {
        newRegionData[regionCode] = { value };
      }
      if (oldVal === value) return s;
      const display = (v: number | undefined) =>
        v === undefined ? "Master Baseline" : formatSlabValue(v, slab.unit);
      const ch: ChangeRecord = {
        id: cid(),
        slabId,
        tableId: slab.tableId,
        field: `regionData.${regionCode}`,
        oldValue: oldVal,
        newValue: value,
        regionCode,
        changedBy: CURRENT_USER,
        changeType: "OVERRIDE",
        timestamp: ts(),
        label: `Value Slabs / ${slabLabel(slab)} — ${regionCode}: ${display(oldVal)} → ${display(value ?? undefined)}`,
      };
      return {
        slabs: s.slabs.map((x) => (x.id === slabId ? { ...x, regionData: newRegionData } : x)),
        changes: [ch, ...s.changes],
      };
    }),

  addExtraSlab: (tableId, regionCode) =>
    set((s) => {
      const id = `xs_${Date.now()}`;
      const extra: RegionExtraSlab = {
        id,
        tableId,
        regionCode,
        gsrFrom: 0,
        gsrTo: 0,
        value: 0,
      };
      const ch: ChangeRecord = {
        id: cid(),
        slabId: id,
        tableId,
        field: "extraRow",
        oldValue: null,
        newValue: id,
        regionCode,
        changedBy: CURRENT_USER,
        changeType: "CREATE",
        timestamp: ts(),
        label: `Value Slabs — ${regionCode}: added new region-only slab`,
      };
      return { extraSlabs: [...s.extraSlabs, extra], changes: [ch, ...s.changes] };
    }),

  updateExtraSlab: (id, patch) =>
    set((s) => ({
      extraSlabs: s.extraSlabs.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    })),

  deleteExtraSlab: (id) =>
    set((s) => ({ extraSlabs: s.extraSlabs.filter((x) => x.id !== id) })),

  hideSlabForRegion: (slabId, regionCode) =>
    set((s) => {
      const existing = s.excludedSlabs[regionCode] ?? [];
      if (existing.includes(slabId)) return s;
      const slab = s.slabs.find((x) => x.id === slabId);
      const ch: ChangeRecord = {
        id: cid(),
        slabId,
        tableId: slab?.tableId ?? "gsr_to_cn_rupees",
        field: "hidden",
        oldValue: false,
        newValue: true,
        regionCode,
        changedBy: CURRENT_USER,
        changeType: "HIDE",
        timestamp: ts(),
        label: `Value Slabs / ${slab ? slabLabel(slab) : ""} — ${regionCode}: hidden`,
      };
      return {
        excludedSlabs: { ...s.excludedSlabs, [regionCode]: [...existing, slabId] },
        changes: [ch, ...s.changes],
      };
    }),

  unhideSlabForRegion: (slabId, regionCode) =>
    set((s) => {
      const existing = s.excludedSlabs[regionCode] ?? [];
      if (!existing.includes(slabId)) return s;
      return {
        excludedSlabs: { ...s.excludedSlabs, [regionCode]: existing.filter((x) => x !== slabId) },
      };
    }),

  revertChange: (id) =>
    set((s) => ({ changes: s.changes.filter((c) => c.id !== id) })),
  clearAllChanges: () => set({ changes: [] }),
}));

// helper: effective value for a region (taking override, parent override, or master)
export function effectiveValue(
  slab: ValueSlab,
  regionCode: string | null,
  parentRegionCode?: string | null,
): number {
  if (!regionCode) return slab.value;
  const own = slab.regionData[regionCode]?.value;
  if (own !== undefined) return own;
  if (parentRegionCode) {
    const inherited = slab.regionData[parentRegionCode]?.value;
    if (inherited !== undefined) return inherited;
  }
  return slab.value;
}

export function isOverridden(slab: ValueSlab, regionCode: string): boolean {
  return slab.regionData[regionCode]?.value !== undefined;
}

export function isInherited(
  slab: ValueSlab,
  regionCode: string,
  parentRegionCode?: string | null,
): boolean {
  if (slab.regionData[regionCode]?.value !== undefined) return false;
  if (!parentRegionCode) return false;
  return slab.regionData[parentRegionCode]?.value !== undefined;
}