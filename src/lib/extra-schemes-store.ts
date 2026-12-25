import { create } from "zustand";

// ---------- shared primitives ----------
export interface Slab {
  id: string;
  min: number;
  max: number | null; // null = open-ended (>= min)
  value: number | string;
  regionData?: Record<string, number | string>; // region overrides
  regionRange?: Record<string, { min: number; max: number | null }>; // region GSR override
  column?: number; // visual column index for premium/luxury split rendering
}

export interface GiftTier {
  id: string;
  minGsr: number;
  gift: string;
  regionGsr?: Record<string, number>;
  regionGift?: Record<string, string>;
}

export interface SubSection {
  id: string;
  title: string;
  footnote?: string;
  valueKind: "percent" | "rupees_fixed" | "rupees_per_bag" | "multi_percent";
  unitLabel?: string; // shown next to volume column header e.g. "Vol(L)", "Vol(Kg)"
  valueColumns?: string[]; // for multi_percent
  extraColumns?: { key: string; label: string }[];
  slabs: Slab[];
  multiSlabs?: Record<string, Slab[]>; // for multi_percent (per column)
  extraValues?: Record<string, Record<string, string>>; // slabId -> { extraKey: value }
}

export interface Component {
  id: string;
  title: string;
  products: string[];
  subsections: SubSection[];
}

// ---------- per-scheme state ----------
export interface EarlyBirdBlock {
  id: string;
  dateRange: [string, string];
  products: string[]; // empty = all
  slabs: Slab[]; // value = CN%
  regionDateRange?: Record<string, [string, string]>; // region date override
}

export interface EarlyBirdState {
  title: string;
  intro: string;
  blocks: EarlyBirdBlock[];
}

export interface PremiumLuxState {
  title: string;
  dateRange: [string, string];
  intro: string;
  products: string[];
  slabs: Slab[];
  splitInto: number; // visual columns
  regionDateRange?: Record<string, [string, string]>;
}

export interface SeasonalState {
  title: string;
  dateRange: [string, string];
  intro: string;
  tiers: GiftTier[];
  regionDateRange?: Record<string, [string, string]>;
}

export interface VolumeSlabsState {
  components: Component[];
}

// ---------- helpers ----------
const nid = (p: string) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

// ---------- seeds ----------
const SEED_EARLY: EarlyBirdState = {
  title: "Early Bird & related benefits",
  intro: "Get additional CN along with value slab CN applicable on entire month lifting as per the table below:",
  blocks: [
    {
      id: nid("eb"),
      dateRange: ["2026-03-01", "2026-03-10"],
      products: [],
      slabs: [
        { id: nid("s"), min: 50000, max: 99999, value: 0.5 },
        { id: nid("s"), min: 100000, max: 199999, value: 0.75 },
        { id: nid("s"), min: 200000, max: null, value: 1 },
      ],
    },
    {
      id: nid("eb"),
      dateRange: ["2026-03-01", "2026-03-17"],
      products: [],
      slabs: [
        { id: nid("s"), min: 100000, max: 199999, value: 0.5 },
        { id: nid("s"), min: 200000, max: 399999, value: 0.75 },
        { id: nid("s"), min: 400000, max: null, value: 1 },
      ],
    },
    {
      id: nid("eb"),
      dateRange: ["2026-03-01", "2026-03-24"],
      products: [],
      slabs: [
        { id: nid("s"), min: 200000, max: 399999, value: 0.5 },
        { id: nid("s"), min: 400000, max: 749999, value: 0.75 },
        { id: nid("s"), min: 750000, max: null, value: 1 },
      ],
    },
  ],
};

const SEED_PREMIUM: PremiumLuxState = {
  title: "Premium Scheme",
  dateRange: ["2026-04-01", "2026-04-30"],
  intro: "Volume-based CN% on premium SKUs.",
  products: ["Calista Ever Stay", "Calista Silk", "Weather Coat Premium"],
  slabs: [
    { id: nid("s"), min: 100, max: 199, value: 2, column: 0 },
    { id: nid("s"), min: 200, max: 399, value: 3, column: 0 },
    { id: nid("s"), min: 400, max: 599, value: 4, column: 0 },
    { id: nid("s"), min: 600, max: 999, value: 5, column: 1 },
    { id: nid("s"), min: 1000, max: 1999, value: 6, column: 1 },
    { id: nid("s"), min: 2000, max: null, value: 7, column: 1 },
  ],
  splitInto: 2,
};

const SEED_LUXURY: PremiumLuxState = {
  title: "Luxury Scheme",
  dateRange: ["2026-04-01", "2026-04-30"],
  intro: "Volume-based CN% on luxury SKUs.",
  products: ["One Pure Legend", "One Pure Elegance", "One True Vision"],
  slabs: [
    { id: nid("s"), min: 50, max: 99, value: 1.5, column: 0 },
    { id: nid("s"), min: 100, max: 199, value: 2.5, column: 0 },
    { id: nid("s"), min: 200, max: 399, value: 3.5, column: 0 },
    { id: nid("s"), min: 400, max: 799, value: 4.5, column: 1 },
    { id: nid("s"), min: 800, max: 1499, value: 5.5, column: 1 },
    { id: nid("s"), min: 1500, max: null, value: 6.5, column: 1 },
  ],
  splitInto: 2,
};

const SEED_SEASONAL: SeasonalState = {
  title: "Holi Bonanza",
  dateRange: ["2026-03-01", "2026-03-10"],
  intro: "Get your Gifts as per below billing GSR.",
  tiers: [
    { id: nid("g"), minGsr: 100000, gift: "Silver coin 10g" },
    { id: nid("g"), minGsr: 250000, gift: "Smart watch" },
    { id: nid("g"), minGsr: 500000, gift: "iPad (8th gen)" },
    { id: nid("g"), minGsr: 1000000, gift: "Domestic 3N/4D holiday for 2" },
  ],
};

const SEED_VOLUME: VolumeSlabsState = {
  components: [
    {
      id: nid("c"),
      title: "1st Component — Style Color Smart & Power Bright",
      products: ["Style Color Smart Shine", "Power Bright"],
      subsections: [
        {
          id: nid("ss"),
          title: "One Time CN(₹)",
          valueKind: "rupees_fixed",
          unitLabel: "Vol(L)",
          slabs: [
            { id: nid("s"), min: 500, max: 999, value: 600 },
            { id: nid("s"), min: 1000, max: 1999, value: 1500 },
            { id: nid("s"), min: 2000, max: null, value: 3500 },
          ],
        },
        {
          id: nid("ss"),
          title: "CN %",
          footnote: "*1-10th Mar",
          valueKind: "percent",
          unitLabel: "Vol(L)",
          slabs: [
            { id: nid("s"), min: 100, max: 199, value: 2 },
            { id: nid("s"), min: 200, max: 399, value: 3 },
            { id: nid("s"), min: 400, max: null, value: 4 },
          ],
        },
      ],
    },
    {
      id: nid("c"),
      title: "6th Component — Putties (PHP / PSP / PFP / PCP / PWP / Salt Seal)",
      products: ["Putty"],
      subsections: [
        {
          id: nid("ss"),
          title: "CN % by SKU",
          valueKind: "multi_percent",
          unitLabel: "Vol(Kg)",
          valueColumns: ["PHP", "PSP", "PFP", "PCP", "PWP", "Salt Seal"],
          slabs: [
            { id: nid("s"), min: 500, max: 999, value: 0 },
            { id: nid("s"), min: 1000, max: 1999, value: 0 },
            { id: nid("s"), min: 2000, max: null, value: 0 },
          ],
          multiSlabs: {},
        },
      ],
    },
    {
      id: nid("c"),
      title: "9th Component — Additional Offer (per bag)",
      products: ["Cement Primer Bags"],
      subsections: [
        {
          id: nid("ss"),
          title: "CN per bag",
          valueKind: "rupees_per_bag",
          unitLabel: "Vol(Kg)",
          slabs: [
            { id: nid("s"), min: 1000, max: 4999, value: "35 per bag" },
            { id: nid("s"), min: 5000, max: null, value: "40 per bag" },
          ],
        },
      ],
    },
    {
      id: nid("c"),
      title: "10th Component — Shade-linked",
      products: ["Designer Shades"],
      subsections: [
        {
          id: nid("ss"),
          title: "CN % with min. shades",
          valueKind: "percent",
          unitLabel: "Vol(L)",
          extraColumns: [{ key: "minShades", label: "Min. Nos. of Shades" }],
          slabs: [
            { id: nid("s"), min: 200, max: 499, value: 2 },
            { id: nid("s"), min: 500, max: null, value: 3 },
          ],
          extraValues: {},
        },
      ],
    },
  ],
};

// ---------- store ----------
interface State {
  earlyBird: EarlyBirdState;
  baselineEarly: EarlyBirdState;
  premium: PremiumLuxState;
  luxury: PremiumLuxState;
  baselinePremium: PremiumLuxState;
  baselineLuxury: PremiumLuxState;
  seasonal: SeasonalState;
  baselineSeasonal: SeasonalState;
  volume: VolumeSlabsState;
  baselineVolume: VolumeSlabsState;

  // change counters per block kind (for sidebar pill)
  changes: Record<string, number>;

  // ---- early bird ----
  setEarly: (patch: Partial<EarlyBirdState>) => void;
  addEarlyBlock: () => void;
  deleteEarlyBlock: (id: string) => void;
  updateEarlyBlock: (id: string, patch: Partial<EarlyBirdBlock>) => void;
  addEarlySlab: (blockId: string) => void;
  updateEarlySlab: (blockId: string, slabId: string, patch: Partial<Slab>) => void;
  deleteEarlySlab: (blockId: string, slabId: string) => void;
  overrideEarlySlabRegion: (
    blockId: string,
    slabId: string,
    regionCode: string,
    value: number | null
  ) => void;
  overrideEarlyBlockDate: (
    blockId: string,
    regionCode: string,
    range: [string, string] | null
  ) => void;
  overrideEarlySlabRange: (
    blockId: string,
    slabId: string,
    regionCode: string,
    range: { min: number; max: number | null } | null
  ) => void;

  // ---- global ----
  clearChanges: () => void;

  // ---- premium / luxury ----
  setPremLux: (kind: "premium" | "luxury", patch: Partial<PremiumLuxState>) => void;
  updatePremLuxSlab: (kind: "premium" | "luxury", id: string, patch: Partial<Slab>) => void;
  addPremLuxSlab: (kind: "premium" | "luxury", columnIndex?: number) => void;
  deletePremLuxSlab: (kind: "premium" | "luxury", id: string) => void;
  overridePremLuxSlabRegion: (
    kind: "premium" | "luxury",
    slabId: string,
    regionCode: string,
    value: number | null
  ) => void;
  overridePremLuxDate: (
    kind: "premium" | "luxury",
    regionCode: string,
    range: [string, string] | null
  ) => void;
  overridePremLuxSlabRange: (
    kind: "premium" | "luxury",
    slabId: string,
    regionCode: string,
    range: { min: number; max: number | null } | null
  ) => void;

  // ---- seasonal ----
  setSeasonal: (patch: Partial<SeasonalState>) => void;
  updateGiftTier: (id: string, patch: Partial<GiftTier>) => void;
  addGiftTier: () => void;
  deleteGiftTier: (id: string) => void;
  overrideSeasonalDate: (regionCode: string, range: [string, string] | null) => void;
  overrideSeasonalTierGsr: (tierId: string, regionCode: string, value: number | null) => void;
  overrideSeasonalTierGift: (tierId: string, regionCode: string, value: string | null) => void;

  // ---- volume slabs ----
  addComponent: () => void;
  deleteComponent: (id: string) => void;
  updateComponent: (id: string, patch: Partial<Component>) => void;
  addSubSection: (componentId: string, valueKind: SubSection["valueKind"]) => void;
  deleteSubSection: (componentId: string, subId: string) => void;
  updateSubSection: (componentId: string, subId: string, patch: Partial<SubSection>) => void;
  addVolSlab: (componentId: string, subId: string) => void;
  deleteVolSlab: (componentId: string, subId: string, slabId: string) => void;
  updateVolSlab: (componentId: string, subId: string, slabId: string, patch: Partial<Slab>) => void;
  setMultiSlabValue: (componentId: string, subId: string, slabId: string, column: string, value: number) => void;
  setExtraValue: (componentId: string, subId: string, slabId: string, key: string, value: string) => void;
  addMultiColumn: (componentId: string, subId: string, name: string) => void;
  removeMultiColumn: (componentId: string, subId: string, name: string) => void;
  addExtraColumn: (componentId: string, subId: string, label: string) => void;
  removeExtraColumn: (componentId: string, subId: string, key: string) => void;
  overrideVolSlabRegion: (
    componentId: string,
    subId: string,
    slabId: string,
    regionCode: string,
    value: number | string | null
  ) => void;
  overrideVolSlabRange: (
    componentId: string,
    subId: string,
    slabId: string,
    regionCode: string,
    range: { min: number; max: number | null } | null
  ) => void;
}

const inc = (changes: Record<string, number>, key: string) => ({ ...changes, [key]: (changes[key] ?? 0) + 1 });

const cloneEarly = (e: EarlyBirdState): EarlyBirdState =>
  typeof structuredClone === "function" ? structuredClone(e) : JSON.parse(JSON.stringify(e));

const clonePL = (s: PremiumLuxState): PremiumLuxState =>
  typeof structuredClone === "function" ? structuredClone(s) : JSON.parse(JSON.stringify(s));

const cloneSeasonal = (s: SeasonalState): SeasonalState =>
  typeof structuredClone === "function" ? structuredClone(s) : JSON.parse(JSON.stringify(s));

const cloneVolume = (s: VolumeSlabsState): VolumeSlabsState =>
  typeof structuredClone === "function" ? structuredClone(s) : JSON.parse(JSON.stringify(s));

export const useExtraSchemes = create<State>((set) => ({
  earlyBird: SEED_EARLY,
  baselineEarly: cloneEarly(SEED_EARLY),
  premium: SEED_PREMIUM,
  luxury: SEED_LUXURY,
  baselinePremium: clonePL(SEED_PREMIUM),
  baselineLuxury: clonePL(SEED_LUXURY),
  seasonal: SEED_SEASONAL,
  baselineSeasonal: cloneSeasonal(SEED_SEASONAL),
  volume: SEED_VOLUME,
  baselineVolume: cloneVolume(SEED_VOLUME),
  changes: {},

  setEarly: (patch) =>
    set((s) => ({ earlyBird: { ...s.earlyBird, ...patch }, changes: inc(s.changes, "early_bird") })),

  addEarlyBlock: () =>
    set((s) => ({
      earlyBird: {
        ...s.earlyBird,
        blocks: [
          ...s.earlyBird.blocks,
          {
            id: nid("eb"),
            dateRange: ["2026-03-01", "2026-03-31"],
            products: [],
            slabs: [{ id: nid("s"), min: 0, max: null, value: 0.5 }],
          },
        ],
      },
      changes: inc(s.changes, "early_bird"),
    })),

  deleteEarlyBlock: (id) =>
    set((s) => ({
      earlyBird: { ...s.earlyBird, blocks: s.earlyBird.blocks.filter((b) => b.id !== id) },
      changes: inc(s.changes, "early_bird"),
    })),

  updateEarlyBlock: (id, patch) =>
    set((s) => ({
      earlyBird: {
        ...s.earlyBird,
        blocks: s.earlyBird.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      },
      changes: inc(s.changes, "early_bird"),
    })),

  addEarlySlab: (blockId) =>
    set((s) => ({
      earlyBird: {
        ...s.earlyBird,
        blocks: s.earlyBird.blocks.map((b) => {
          if (b.id !== blockId) return b;
          const last = b.slabs[b.slabs.length - 1];
          const min = last ? (last.max ?? Number(last.min)) + 1 : 0;
          return { ...b, slabs: [...b.slabs, { id: nid("s"), min, max: min + 99999, value: 0 }] };
        }),
      },
      changes: inc(s.changes, "early_bird"),
    })),

  updateEarlySlab: (blockId, slabId, patch) =>
    set((s) => ({
      earlyBird: {
        ...s.earlyBird,
        blocks: s.earlyBird.blocks.map((b) =>
          b.id === blockId
            ? { ...b, slabs: b.slabs.map((sl) => (sl.id === slabId ? { ...sl, ...patch } : sl)) }
            : b
        ),
      },
      changes: inc(s.changes, "early_bird"),
    })),

  deleteEarlySlab: (blockId, slabId) =>
    set((s) => ({
      earlyBird: {
        ...s.earlyBird,
        blocks: s.earlyBird.blocks.map((b) =>
          b.id === blockId ? { ...b, slabs: b.slabs.filter((sl) => sl.id !== slabId) } : b
        ),
      },
      changes: inc(s.changes, "early_bird"),
    })),

  overrideEarlySlabRegion: (blockId, slabId, regionCode, value) =>
    set((s) => ({
      earlyBird: {
        ...s.earlyBird,
        blocks: s.earlyBird.blocks.map((b) => {
          if (b.id !== blockId) return b;
          return {
            ...b,
            slabs: b.slabs.map((sl) => {
              if (sl.id !== slabId) return sl;
              const rd = { ...(sl.regionData ?? {}) };
              if (value === null) delete rd[regionCode];
              else rd[regionCode] = value;
              return { ...sl, regionData: rd };
            }),
          };
        }),
      },
      changes: inc(s.changes, "early_bird"),
    })),

  overrideEarlyBlockDate: (blockId, regionCode, range) =>
    set((s) => ({
      earlyBird: {
        ...s.earlyBird,
        blocks: s.earlyBird.blocks.map((b) => {
          if (b.id !== blockId) return b;
          const rd = { ...(b.regionDateRange ?? {}) };
          if (range === null) delete rd[regionCode];
          else rd[regionCode] = range;
          return { ...b, regionDateRange: rd };
        }),
      },
      changes: inc(s.changes, "early_bird"),
    })),

  overrideEarlySlabRange: (blockId, slabId, regionCode, range) =>
    set((s) => ({
      earlyBird: {
        ...s.earlyBird,
        blocks: s.earlyBird.blocks.map((b) => {
          if (b.id !== blockId) return b;
          return {
            ...b,
            slabs: b.slabs.map((sl) => {
              if (sl.id !== slabId) return sl;
              const rr = { ...(sl.regionRange ?? {}) };
              if (range === null) delete rr[regionCode];
              else rr[regionCode] = range;
              return { ...sl, regionRange: rr };
            }),
          };
        }),
      },
      changes: inc(s.changes, "early_bird"),
    })),

  clearChanges: () =>
    set((s) => ({
      changes: {},
      baselineEarly: cloneEarly(s.earlyBird),
      baselinePremium: clonePL(s.premium),
      baselineLuxury: clonePL(s.luxury),
      baselineSeasonal: cloneSeasonal(s.seasonal),
      baselineVolume: cloneVolume(s.volume),
    })),

  setPremLux: (kind, patch) =>
    set((s) => ({ [kind]: { ...s[kind], ...patch }, changes: inc(s.changes, kind) }) as Partial<State>),

  updatePremLuxSlab: (kind, id, patch) =>
    set((s) => ({
      [kind]: { ...s[kind], slabs: s[kind].slabs.map((x) => (x.id === id ? { ...x, ...patch } : x)) },
      changes: inc(s.changes, kind),
    }) as Partial<State>),

  addPremLuxSlab: (kind, columnIndex = 0) =>
    set((s) => {
      // last slab in the target column (or overall, as fallback)
      const inCol = s[kind].slabs.filter((sl) => (sl.column ?? 0) === columnIndex);
      const last = inCol[inCol.length - 1] ?? s[kind].slabs[s[kind].slabs.length - 1];
      const min = last ? (last.max ?? Number(last.min)) + 1 : 0;
      return {
        [kind]: {
          ...s[kind],
          slabs: [
            ...s[kind].slabs,
            { id: nid("s"), min, max: min + 99, value: 0, column: columnIndex },
          ],
        },
        changes: inc(s.changes, kind),
      } as Partial<State>;
    }),

  deletePremLuxSlab: (kind, id) =>
    set((s) => ({
      [kind]: { ...s[kind], slabs: s[kind].slabs.filter((x) => x.id !== id) },
      changes: inc(s.changes, kind),
    }) as Partial<State>),

  overridePremLuxSlabRegion: (kind, slabId, regionCode, value) =>
    set((s) => ({
      [kind]: {
        ...s[kind],
        slabs: s[kind].slabs.map((sl) => {
          if (sl.id !== slabId) return sl;
          const rd = { ...(sl.regionData ?? {}) };
          if (value === null) delete rd[regionCode];
          else rd[regionCode] = value;
          return { ...sl, regionData: rd };
        }),
      },
      changes: inc(s.changes, kind),
    }) as Partial<State>),

  overridePremLuxDate: (kind, regionCode, range) =>
    set((s) => {
      const rd = { ...(s[kind].regionDateRange ?? {}) };
      if (range === null) delete rd[regionCode];
      else rd[regionCode] = range;
      return {
        [kind]: { ...s[kind], regionDateRange: rd },
        changes: inc(s.changes, kind),
      } as Partial<State>;
    }),

  overridePremLuxSlabRange: (kind, slabId, regionCode, range) =>
    set((s) => ({
      [kind]: {
        ...s[kind],
        slabs: s[kind].slabs.map((sl) => {
          if (sl.id !== slabId) return sl;
          const rr = { ...(sl.regionRange ?? {}) };
          if (range === null) delete rr[regionCode];
          else rr[regionCode] = range;
          return { ...sl, regionRange: rr };
        }),
      },
      changes: inc(s.changes, kind),
    }) as Partial<State>),

  setSeasonal: (patch) =>
    set((s) => ({ seasonal: { ...s.seasonal, ...patch }, changes: inc(s.changes, "seasonal") })),

  updateGiftTier: (id, patch) =>
    set((s) => ({
      seasonal: {
        ...s.seasonal,
        tiers: s.seasonal.tiers.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      },
      changes: inc(s.changes, "seasonal"),
    })),

  addGiftTier: () =>
    set((s) => {
      const last = s.seasonal.tiers[s.seasonal.tiers.length - 1];
      const minGsr = last ? last.minGsr * 2 : 100000;
      return {
        seasonal: { ...s.seasonal, tiers: [...s.seasonal.tiers, { id: nid("g"), minGsr, gift: "" }] },
        changes: inc(s.changes, "seasonal"),
      };
    }),

  deleteGiftTier: (id) =>
    set((s) => ({
      seasonal: { ...s.seasonal, tiers: s.seasonal.tiers.filter((t) => t.id !== id) },
      changes: inc(s.changes, "seasonal"),
    })),

  overrideSeasonalDate: (regionCode, range) =>
    set((s) => {
      const rd = { ...(s.seasonal.regionDateRange ?? {}) };
      if (range === null) delete rd[regionCode];
      else rd[regionCode] = range;
      return {
        seasonal: { ...s.seasonal, regionDateRange: rd },
        changes: inc(s.changes, "seasonal"),
      };
    }),

  overrideSeasonalTierGsr: (tierId, regionCode, value) =>
    set((s) => ({
      seasonal: {
        ...s.seasonal,
        tiers: s.seasonal.tiers.map((t) => {
          if (t.id !== tierId) return t;
          const rg = { ...(t.regionGsr ?? {}) };
          if (value === null) delete rg[regionCode];
          else rg[regionCode] = value;
          return { ...t, regionGsr: rg };
        }),
      },
      changes: inc(s.changes, "seasonal"),
    })),

  overrideSeasonalTierGift: (tierId, regionCode, value) =>
    set((s) => ({
      seasonal: {
        ...s.seasonal,
        tiers: s.seasonal.tiers.map((t) => {
          if (t.id !== tierId) return t;
          const rg = { ...(t.regionGift ?? {}) };
          if (value === null) delete rg[regionCode];
          else rg[regionCode] = value;
          return { ...t, regionGift: rg };
        }),
      },
      changes: inc(s.changes, "seasonal"),
    })),

  addComponent: () =>
    set((s) => ({
      volume: {
        components: [
          ...s.volume.components,
          {
            id: nid("c"),
            title: `New Component`,
            products: [],
            subsections: [
              {
                id: nid("ss"),
                title: "CN %",
                valueKind: "percent",
                unitLabel: "Vol(L)",
                slabs: [{ id: nid("s"), min: 0, max: null, value: 0 }],
              },
            ],
          },
        ],
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  deleteComponent: (id) =>
    set((s) => ({
      volume: { components: s.volume.components.filter((c) => c.id !== id) },
      changes: inc(s.changes, "volume_slabs"),
    })),

  updateComponent: (id, patch) =>
    set((s) => ({
      volume: { components: s.volume.components.map((c) => (c.id === id ? { ...c, ...patch } : c)) },
      changes: inc(s.changes, "volume_slabs"),
    })),

  addSubSection: (componentId, valueKind) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) =>
          c.id === componentId
            ? {
                ...c,
                subsections: [
                  ...c.subsections,
                  {
                    id: nid("ss"),
                    title: "New sub-section",
                    valueKind,
                    unitLabel: "Vol(L)",
                    valueColumns: valueKind === "multi_percent" ? ["Col A", "Col B"] : undefined,
                    slabs: [{ id: nid("s"), min: 0, max: null, value: valueKind === "rupees_per_bag" ? "0 per bag" : 0 }],
                    multiSlabs: valueKind === "multi_percent" ? {} : undefined,
                  },
                ],
              }
            : c
        ),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  deleteSubSection: (componentId, subId) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) =>
          c.id === componentId ? { ...c, subsections: c.subsections.filter((ss) => ss.id !== subId) } : c
        ),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  updateSubSection: (componentId, subId, patch) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) =>
          c.id === componentId
            ? { ...c, subsections: c.subsections.map((ss) => (ss.id === subId ? { ...ss, ...patch } : ss)) }
            : c
        ),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  addVolSlab: (componentId, subId) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) =>
          c.id === componentId
            ? {
                ...c,
                subsections: c.subsections.map((ss) => {
                  if (ss.id !== subId) return ss;
                  const last = ss.slabs[ss.slabs.length - 1];
                  const min = last ? (last.max ?? Number(last.min)) + 1 : 0;
                  const value: number | string = ss.valueKind === "rupees_per_bag" ? "0 per bag" : 0;
                  return { ...ss, slabs: [...ss.slabs, { id: nid("s"), min, max: min + 99, value }] };
                }),
              }
            : c
        ),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  deleteVolSlab: (componentId, subId, slabId) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) =>
          c.id === componentId
            ? {
                ...c,
                subsections: c.subsections.map((ss) =>
                  ss.id === subId ? { ...ss, slabs: ss.slabs.filter((sl) => sl.id !== slabId) } : ss
                ),
              }
            : c
        ),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  updateVolSlab: (componentId, subId, slabId, patch) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) =>
          c.id === componentId
            ? {
                ...c,
                subsections: c.subsections.map((ss) =>
                  ss.id === subId
                    ? { ...ss, slabs: ss.slabs.map((sl) => (sl.id === slabId ? { ...sl, ...patch } : sl)) }
                    : ss
                ),
              }
            : c
        ),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  setMultiSlabValue: (componentId, subId, slabId, column, value) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) => {
          if (c.id !== componentId) return c;
          return {
            ...c,
            subsections: c.subsections.map((ss) => {
              if (ss.id !== subId) return ss;
              const ms = { ...(ss.multiSlabs ?? {}) };
              const col = [...(ms[column] ?? [])];
              const existingIdx = col.findIndex((x) => x.id === slabId);
              if (existingIdx >= 0) col[existingIdx] = { ...col[existingIdx], value };
              else col.push({ id: slabId, min: 0, max: null, value });
              ms[column] = col;
              return { ...ss, multiSlabs: ms };
            }),
          };
        }),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  setExtraValue: (componentId, subId, slabId, key, value) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) => {
          if (c.id !== componentId) return c;
          return {
            ...c,
            subsections: c.subsections.map((ss) => {
              if (ss.id !== subId) return ss;
              const ev = { ...(ss.extraValues ?? {}) };
              ev[slabId] = { ...(ev[slabId] ?? {}), [key]: value };
              return { ...ss, extraValues: ev };
            }),
          };
        }),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  addMultiColumn: (componentId, subId, name) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) =>
          c.id === componentId
            ? {
                ...c,
                subsections: c.subsections.map((ss) =>
                  ss.id === subId ? { ...ss, valueColumns: [...(ss.valueColumns ?? []), name] } : ss
                ),
              }
            : c
        ),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  removeMultiColumn: (componentId, subId, name) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) =>
          c.id === componentId
            ? {
                ...c,
                subsections: c.subsections.map((ss) =>
                  ss.id === subId
                    ? { ...ss, valueColumns: (ss.valueColumns ?? []).filter((x) => x !== name) }
                    : ss
                ),
              }
            : c
        ),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  addExtraColumn: (componentId, subId, label) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) =>
          c.id === componentId
            ? {
                ...c,
                subsections: c.subsections.map((ss) => {
                  if (ss.id !== subId) return ss;
                  const key = `col_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
                  return {
                    ...ss,
                    extraColumns: [...(ss.extraColumns ?? []), { key, label }],
                  };
                }),
              }
            : c
        ),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  removeExtraColumn: (componentId, subId, key) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) =>
          c.id === componentId
            ? {
                ...c,
                subsections: c.subsections.map((ss) => {
                  if (ss.id !== subId) return ss;
                  const ev = { ...(ss.extraValues ?? {}) };
                  Object.keys(ev).forEach((slabId) => {
                    if (ev[slabId]) {
                      const next = { ...ev[slabId] };
                      delete next[key];
                      ev[slabId] = next;
                    }
                  });
                  return {
                    ...ss,
                    extraColumns: (ss.extraColumns ?? []).filter((c) => c.key !== key),
                    extraValues: ev,
                  };
                }),
              }
            : c
        ),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  overrideVolSlabRegion: (componentId, subId, slabId, regionCode, value) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) => {
          if (c.id !== componentId) return c;
          return {
            ...c,
            subsections: c.subsections.map((ss) => {
              if (ss.id !== subId) return ss;
              return {
                ...ss,
                slabs: ss.slabs.map((sl) => {
                  if (sl.id !== slabId) return sl;
                  const rd = { ...(sl.regionData ?? {}) };
                  if (value === null) delete rd[regionCode];
                  else rd[regionCode] = value;
                  return { ...sl, regionData: rd };
                }),
              };
            }),
          };
        }),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),

  overrideVolSlabRange: (componentId, subId, slabId, regionCode, range) =>
    set((s) => ({
      volume: {
        components: s.volume.components.map((c) => {
          if (c.id !== componentId) return c;
          return {
            ...c,
            subsections: c.subsections.map((ss) => {
              if (ss.id !== subId) return ss;
              return {
                ...ss,
                slabs: ss.slabs.map((sl) => {
                  if (sl.id !== slabId) return sl;
                  const rr = { ...(sl.regionRange ?? {}) };
                  if (range === null) delete rr[regionCode];
                  else rr[regionCode] = range;
                  return { ...sl, regionRange: rr };
                }),
              };
            }),
          };
        }),
      },
      changes: inc(s.changes, "volume_slabs"),
    })),
}));

export function multiSlabValue(ss: SubSection, slabId: string, column: string): number {
  const col = ss.multiSlabs?.[column];
  if (!col) return 0;
  const found = col.find((x) => x.id === slabId);
  return typeof found?.value === "number" ? found.value : 0;
}

// ---------------- Early Bird diff ----------------
export interface SchemeChangeEntry {
  id: string;
  scope: string;
  path: string;
  field: string;
  oldValue?: string;
  newValue?: string;
  kind: "EDIT" | "CREATE" | "DELETE";
}

const fmtDate = (d: string) => {
  const parts = d.split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : d;
};
const rangeLabel = (min: number, max: number | null) =>
  `${min.toLocaleString()}–${max === null ? "∞" : max.toLocaleString()}`;
const blockLabel = (b: EarlyBirdBlock) =>
  `${fmtDate(b.dateRange[0])}→${fmtDate(b.dateRange[1])}`;

export function diffEarlyBird(
  baseline: EarlyBirdState,
  current: EarlyBirdState
): SchemeChangeEntry[] {
  const out: SchemeChangeEntry[] = [];
  const baseBlocks = new Map(baseline.blocks.map((b) => [b.id, b]));
  const curBlocks = new Map(current.blocks.map((b) => [b.id, b]));

  if (baseline.title !== current.title)
    out.push({ id: "eb-title", scope: "Early Bird", path: "", field: "Title", oldValue: baseline.title, newValue: current.title, kind: "EDIT" });
  if (baseline.intro !== current.intro)
    out.push({ id: "eb-intro", scope: "Early Bird", path: "", field: "Intro", oldValue: baseline.intro, newValue: current.intro, kind: "EDIT" });

  for (const [id, cur] of curBlocks) {
    const base = baseBlocks.get(id);
    const path = blockLabel(cur);
    if (!base) {
      out.push({ id: `eb-bn-${id}`, scope: "Early Bird", path, field: "Date range", kind: "CREATE" });
      continue;
    }
    if (base.dateRange[0] !== cur.dateRange[0] || base.dateRange[1] !== cur.dateRange[1]) {
      out.push({
        id: `eb-bd-${id}`, scope: "Early Bird", path, field: "Date range",
        oldValue: `${fmtDate(base.dateRange[0])}→${fmtDate(base.dateRange[1])}`,
        newValue: `${fmtDate(cur.dateRange[0])}→${fmtDate(cur.dateRange[1])}`,
        kind: "EDIT",
      });
    }
    if (JSON.stringify(base.products) !== JSON.stringify(cur.products)) {
      out.push({
        id: `eb-bp-${id}`, scope: "Early Bird", path, field: "Products",
        oldValue: base.products.length ? base.products.join(", ") : "All",
        newValue: cur.products.length ? cur.products.join(", ") : "All",
        kind: "EDIT",
      });
    }
    const baseRD = base.regionDateRange ?? {};
    const curRD = cur.regionDateRange ?? {};
    const dcodes = new Set([...Object.keys(baseRD), ...Object.keys(curRD)]);
    for (const code of dcodes) {
      if (JSON.stringify(baseRD[code]) !== JSON.stringify(curRD[code])) {
        out.push({
          id: `eb-rd-${id}-${code}`, scope: "Early Bird", path, field: `${code} dates`,
          oldValue: baseRD[code] ? `${fmtDate(baseRD[code][0])}→${fmtDate(baseRD[code][1])}` : "(master)",
          newValue: curRD[code] ? `${fmtDate(curRD[code][0])}→${fmtDate(curRD[code][1])}` : "(master)",
          kind: "EDIT",
        });
      }
    }
    const baseSlabs = new Map(base.slabs.map((s) => [s.id, s]));
    const curSlabs = new Map(cur.slabs.map((s) => [s.id, s]));
    for (const [sid, sc] of curSlabs) {
      const sb = baseSlabs.get(sid);
      const slabPath = `${path} › ${rangeLabel(Number(sc.min), sc.max)}`;
      if (!sb) {
        out.push({ id: `eb-sn-${sid}`, scope: "Early Bird", path: slabPath, field: "Slab", kind: "CREATE" });
        continue;
      }
      if (Number(sb.min) !== Number(sc.min) || sb.max !== sc.max) {
        out.push({
          id: `eb-sr-${sid}`, scope: "Early Bird", path, field: "Slab range",
          oldValue: rangeLabel(Number(sb.min), sb.max),
          newValue: rangeLabel(Number(sc.min), sc.max),
          kind: "EDIT",
        });
      }
      if (sb.value !== sc.value) {
        out.push({
          id: `eb-sv-${sid}`, scope: "Early Bird", path: slabPath, field: "CN %",
          oldValue: `${sb.value}%`, newValue: `${sc.value}%`, kind: "EDIT",
        });
      }
      const bRD = sb.regionData ?? {};
      const cRD = sc.regionData ?? {};
      const codes = new Set([...Object.keys(bRD), ...Object.keys(cRD)]);
      for (const code of codes) {
        if (bRD[code] !== cRD[code]) {
          out.push({
            id: `eb-srd-${sid}-${code}`, scope: "Early Bird", path: slabPath, field: `${code} CN %`,
            oldValue: bRD[code] !== undefined ? `${bRD[code]}%` : "(master)",
            newValue: cRD[code] !== undefined ? `${cRD[code]}%` : "(master)",
            kind: "EDIT",
          });
        }
      }
      const bRR = sb.regionRange ?? {};
      const cRR = sc.regionRange ?? {};
      const rcodes = new Set([...Object.keys(bRR), ...Object.keys(cRR)]);
      for (const code of rcodes) {
        if (JSON.stringify(bRR[code]) !== JSON.stringify(cRR[code])) {
          out.push({
            id: `eb-srr-${sid}-${code}`, scope: "Early Bird", path: slabPath, field: `${code} range`,
            oldValue: bRR[code] ? rangeLabel(bRR[code].min, bRR[code].max) : "(master)",
            newValue: cRR[code] ? rangeLabel(cRR[code].min, cRR[code].max) : "(master)",
            kind: "EDIT",
          });
        }
      }
    }
    for (const [sid, sb] of baseSlabs) {
      if (!curSlabs.has(sid)) {
        out.push({
          id: `eb-sd-${sid}`, scope: "Early Bird",
          path: `${path} › ${rangeLabel(Number(sb.min), sb.max)}`,
          field: "Slab", kind: "DELETE",
        });
      }
    }
  }
  for (const [id, b] of baseBlocks) {
    if (!curBlocks.has(id)) {
      out.push({ id: `eb-bdel-${id}`, scope: "Early Bird", path: blockLabel(b), field: "Date range", kind: "DELETE" });
    }
  }
  return out;
}

// ---------------- Premium / Luxury diff ----------------
export function diffPremLux(
  kind: "premium" | "luxury",
  baseline: PremiumLuxState,
  current: PremiumLuxState
): SchemeChangeEntry[] {
  const out: SchemeChangeEntry[] = [];
  const scope = kind === "premium" ? "Premium Scheme" : "Luxury Scheme";
  const prefix = kind === "premium" ? "pl-p" : "pl-l";

  if (baseline.title !== current.title)
    out.push({ id: `${prefix}-title`, scope, path: "", field: "Title", oldValue: baseline.title, newValue: current.title, kind: "EDIT" });
  if (baseline.intro !== current.intro)
    out.push({ id: `${prefix}-intro`, scope, path: "", field: "Intro", oldValue: baseline.intro, newValue: current.intro, kind: "EDIT" });
  if (baseline.dateRange[0] !== current.dateRange[0] || baseline.dateRange[1] !== current.dateRange[1]) {
    out.push({
      id: `${prefix}-dates`, scope, path: "", field: "Date range",
      oldValue: `${fmtDate(baseline.dateRange[0])}→${fmtDate(baseline.dateRange[1])}`,
      newValue: `${fmtDate(current.dateRange[0])}→${fmtDate(current.dateRange[1])}`,
      kind: "EDIT",
    });
  }
  if (JSON.stringify(baseline.products) !== JSON.stringify(current.products)) {
    out.push({
      id: `${prefix}-products`, scope, path: "", field: "Products",
      oldValue: baseline.products.join(", "),
      newValue: current.products.join(", "),
      kind: "EDIT",
    });
  }
  const baseRD = baseline.regionDateRange ?? {};
  const curRD = current.regionDateRange ?? {};
  const dcodes = new Set([...Object.keys(baseRD), ...Object.keys(curRD)]);
  for (const code of dcodes) {
    if (JSON.stringify(baseRD[code]) !== JSON.stringify(curRD[code])) {
      out.push({
        id: `${prefix}-rd-${code}`, scope, path: "", field: `${code} dates`,
        oldValue: baseRD[code] ? `${fmtDate(baseRD[code][0])}→${fmtDate(baseRD[code][1])}` : "(master)",
        newValue: curRD[code] ? `${fmtDate(curRD[code][0])}→${fmtDate(curRD[code][1])}` : "(master)",
        kind: "EDIT",
      });
    }
  }
  const baseSlabs = new Map(baseline.slabs.map((s) => [s.id, s]));
  const curSlabs = new Map(current.slabs.map((s) => [s.id, s]));
  for (const [sid, sc] of curSlabs) {
    const sb = baseSlabs.get(sid);
    const slabPath = rangeLabel(Number(sc.min), sc.max);
    if (!sb) {
      out.push({ id: `${prefix}-sn-${sid}`, scope, path: slabPath, field: "Slab", kind: "CREATE" });
      continue;
    }
    if (Number(sb.min) !== Number(sc.min) || sb.max !== sc.max) {
      out.push({
        id: `${prefix}-sr-${sid}`, scope, path: "", field: "Slab range",
        oldValue: rangeLabel(Number(sb.min), sb.max),
        newValue: rangeLabel(Number(sc.min), sc.max),
        kind: "EDIT",
      });
    }
    if (sb.value !== sc.value) {
      out.push({
        id: `${prefix}-sv-${sid}`, scope, path: slabPath, field: "CN %",
        oldValue: `${sb.value}%`, newValue: `${sc.value}%`, kind: "EDIT",
      });
    }
    const bRD = sb.regionData ?? {};
    const cRD = sc.regionData ?? {};
    const codes = new Set([...Object.keys(bRD), ...Object.keys(cRD)]);
    for (const code of codes) {
      if (bRD[code] !== cRD[code]) {
        out.push({
          id: `${prefix}-srd-${sid}-${code}`, scope, path: slabPath, field: `${code} CN %`,
          oldValue: bRD[code] !== undefined ? `${bRD[code]}%` : "(master)",
          newValue: cRD[code] !== undefined ? `${cRD[code]}%` : "(master)",
          kind: "EDIT",
        });
      }
    }
    const bRR = sb.regionRange ?? {};
    const cRR = sc.regionRange ?? {};
    const rcodes = new Set([...Object.keys(bRR), ...Object.keys(cRR)]);
    for (const code of rcodes) {
      if (JSON.stringify(bRR[code]) !== JSON.stringify(cRR[code])) {
        out.push({
          id: `${prefix}-srr-${sid}-${code}`, scope, path: slabPath, field: `${code} range`,
          oldValue: bRR[code] ? rangeLabel(bRR[code].min, bRR[code].max) : "(master)",
          newValue: cRR[code] ? rangeLabel(cRR[code].min, cRR[code].max) : "(master)",
          kind: "EDIT",
        });
      }
    }
  }
  for (const [sid, sb] of baseSlabs) {
    if (!curSlabs.has(sid)) {
      out.push({
        id: `${prefix}-sd-${sid}`, scope,
        path: rangeLabel(Number(sb.min), sb.max),
        field: "Slab", kind: "DELETE",
      });
    }
  }
  return out;
}

// ---------------- Seasonal diff ----------------
export function diffSeasonal(
  baseline: SeasonalState,
  current: SeasonalState
): SchemeChangeEntry[] {
  const out: SchemeChangeEntry[] = [];
  const scope = "Seasonal";
  if (baseline.title !== current.title)
    out.push({ id: "se-title", scope, path: "", field: "Title", oldValue: baseline.title, newValue: current.title, kind: "EDIT" });
  if (baseline.intro !== current.intro)
    out.push({ id: "se-intro", scope, path: "", field: "Intro", oldValue: baseline.intro, newValue: current.intro, kind: "EDIT" });
  if (baseline.dateRange[0] !== current.dateRange[0] || baseline.dateRange[1] !== current.dateRange[1]) {
    out.push({
      id: "se-dates", scope, path: "", field: "Date range",
      oldValue: `${fmtDate(baseline.dateRange[0])}→${fmtDate(baseline.dateRange[1])}`,
      newValue: `${fmtDate(current.dateRange[0])}→${fmtDate(current.dateRange[1])}`,
      kind: "EDIT",
    });
  }
  const baseRD = baseline.regionDateRange ?? {};
  const curRD = current.regionDateRange ?? {};
  const dcodes = new Set([...Object.keys(baseRD), ...Object.keys(curRD)]);
  for (const code of dcodes) {
    if (JSON.stringify(baseRD[code]) !== JSON.stringify(curRD[code])) {
      out.push({
        id: `se-rd-${code}`, scope, path: "", field: `${code} dates`,
        oldValue: baseRD[code] ? `${fmtDate(baseRD[code][0])}→${fmtDate(baseRD[code][1])}` : "(master)",
        newValue: curRD[code] ? `${fmtDate(curRD[code][0])}→${fmtDate(curRD[code][1])}` : "(master)",
        kind: "EDIT",
      });
    }
  }
  const baseTiers = new Map(baseline.tiers.map((t) => [t.id, t]));
  const curTiers = new Map(current.tiers.map((t) => [t.id, t]));
  for (const [id, ct] of curTiers) {
    const bt = baseTiers.get(id);
    const path = `≥ ₹${ct.minGsr.toLocaleString()}`;
    if (!bt) {
      out.push({ id: `se-tn-${id}`, scope, path, field: "Tier", kind: "CREATE" });
      continue;
    }
    if (bt.minGsr !== ct.minGsr) {
      out.push({ id: `se-tg-${id}`, scope, path, field: "GSR ≥",
        oldValue: `₹${bt.minGsr.toLocaleString()}`,
        newValue: `₹${ct.minGsr.toLocaleString()}`, kind: "EDIT" });
    }
    if (bt.gift !== ct.gift) {
      out.push({ id: `se-tgi-${id}`, scope, path, field: "Gift",
        oldValue: bt.gift, newValue: ct.gift, kind: "EDIT" });
    }
    const bRG = bt.regionGsr ?? {};
    const cRG = ct.regionGsr ?? {};
    const gcodes = new Set([...Object.keys(bRG), ...Object.keys(cRG)]);
    for (const code of gcodes) {
      if (bRG[code] !== cRG[code]) {
        out.push({ id: `se-trg-${id}-${code}`, scope, path, field: `${code} GSR`,
          oldValue: bRG[code] !== undefined ? `₹${bRG[code].toLocaleString()}` : "(master)",
          newValue: cRG[code] !== undefined ? `₹${cRG[code].toLocaleString()}` : "(master)",
          kind: "EDIT" });
      }
    }
    const bGI = bt.regionGift ?? {};
    const cGI = ct.regionGift ?? {};
    const gicodes = new Set([...Object.keys(bGI), ...Object.keys(cGI)]);
    for (const code of gicodes) {
      if (bGI[code] !== cGI[code]) {
        out.push({ id: `se-tgir-${id}-${code}`, scope, path, field: `${code} Gift`,
          oldValue: bGI[code] ?? "(master)",
          newValue: cGI[code] ?? "(master)",
          kind: "EDIT" });
      }
    }
  }
  for (const [id, bt] of baseTiers) {
    if (!curTiers.has(id)) {
      out.push({ id: `se-tdel-${id}`, scope, path: `≥ ₹${bt.minGsr.toLocaleString()}`, field: "Tier", kind: "DELETE" });
    }
  }
  return out;
}

// ---------------- Volume Slabs diff ----------------
export function diffVolume(
  baseline: VolumeSlabsState,
  current: VolumeSlabsState
): SchemeChangeEntry[] {
  const out: SchemeChangeEntry[] = [];
  const scope = "Volume Slabs";
  const baseComps = new Map(baseline.components.map((c) => [c.id, c]));
  const curComps = new Map(current.components.map((c) => [c.id, c]));

  for (const [cid, cc] of curComps) {
    const bc = baseComps.get(cid);
    const compPath = cc.title;
    if (!bc) {
      out.push({ id: `vol-cn-${cid}`, scope, path: compPath, field: "Component", kind: "CREATE" });
      continue;
    }
    if (bc.title !== cc.title) {
      out.push({
        id: `vol-ct-${cid}`, scope, path: "", field: "Component title",
        oldValue: bc.title, newValue: cc.title, kind: "EDIT",
      });
    }
    if (JSON.stringify(bc.products) !== JSON.stringify(cc.products)) {
      out.push({
        id: `vol-cp-${cid}`, scope, path: compPath, field: "Products",
        oldValue: bc.products.join(", ") || "All",
        newValue: cc.products.join(", ") || "All",
        kind: "EDIT",
      });
    }
    const baseSS = new Map(bc.subsections.map((ss) => [ss.id, ss]));
    const curSS = new Map(cc.subsections.map((ss) => [ss.id, ss]));
    for (const [sid, cs] of curSS) {
      const bs = baseSS.get(sid);
      const ssPath = `${compPath} › ${cs.title}`;
      if (!bs) {
        out.push({ id: `vol-ssn-${sid}`, scope, path: ssPath, field: "Sub-section", kind: "CREATE" });
        continue;
      }
      if (bs.title !== cs.title) {
        out.push({
          id: `vol-sst-${sid}`, scope, path: compPath, field: "Sub-section title",
          oldValue: bs.title, newValue: cs.title, kind: "EDIT",
        });
      }
      if ((bs.footnote ?? "") !== (cs.footnote ?? "")) {
        out.push({
          id: `vol-ssf-${sid}`, scope, path: ssPath, field: "Footnote",
          oldValue: bs.footnote ?? "(none)", newValue: cs.footnote ?? "(none)", kind: "EDIT",
        });
      }
      if ((bs.unitLabel ?? "") !== (cs.unitLabel ?? "")) {
        out.push({
          id: `vol-ssu-${sid}`, scope, path: ssPath, field: "Unit label",
          oldValue: bs.unitLabel ?? "(none)", newValue: cs.unitLabel ?? "(none)", kind: "EDIT",
        });
      }
      if (bs.valueKind !== cs.valueKind) {
        out.push({
          id: `vol-ssk-${sid}`, scope, path: ssPath, field: "Value kind",
          oldValue: bs.valueKind, newValue: cs.valueKind, kind: "EDIT",
        });
      }
      // extraColumns add/remove/rename
      {
        const bEC = new Map((bs.extraColumns ?? []).map((c) => [c.key, c.label]));
        const cEC = new Map((cs.extraColumns ?? []).map((c) => [c.key, c.label]));
        for (const [k, label] of cEC) {
          if (!bEC.has(k)) {
            out.push({ id: `vol-eca-${sid}-${k}`, scope, path: ssPath, field: `Column "${label}"`, kind: "CREATE" });
          } else if (bEC.get(k) !== label) {
            out.push({
              id: `vol-ecr-${sid}-${k}`, scope, path: ssPath, field: "Column label",
              oldValue: bEC.get(k)!, newValue: label, kind: "EDIT",
            });
          }
        }
        for (const [k, label] of bEC) {
          if (!cEC.has(k)) {
            out.push({ id: `vol-ecd-${sid}-${k}`, scope, path: ssPath, field: `Column "${label}"`, kind: "DELETE" });
          }
        }
      }
      // valueColumns (multi_percent) add/remove
      {
        const bVC = new Set(bs.valueColumns ?? []);
        const cVC = new Set(cs.valueColumns ?? []);
        for (const c of cVC) {
          if (!bVC.has(c)) {
            out.push({ id: `vol-vca-${sid}-${c}`, scope, path: ssPath, field: `Column "${c}"`, kind: "CREATE" });
          }
        }
        for (const c of bVC) {
          if (!cVC.has(c)) {
            out.push({ id: `vol-vcd-${sid}-${c}`, scope, path: ssPath, field: `Column "${c}"`, kind: "DELETE" });
          }
        }
      }
      const baseSlabs = new Map(bs.slabs.map((sl) => [sl.id, sl]));
      const curSlabs = new Map(cs.slabs.map((sl) => [sl.id, sl]));
      for (const [slid, csl] of curSlabs) {
        const bsl = baseSlabs.get(slid);
        const slabPath = `${ssPath} › ${rangeLabel(Number(csl.min), csl.max)}`;
        if (!bsl) {
          out.push({ id: `vol-sln-${slid}`, scope, path: slabPath, field: "Slab", kind: "CREATE" });
          continue;
        }
        if (Number(bsl.min) !== Number(csl.min) || bsl.max !== csl.max) {
          out.push({
            id: `vol-slr-${slid}`, scope, path: ssPath, field: "Slab range",
            oldValue: rangeLabel(Number(bsl.min), bsl.max),
            newValue: rangeLabel(Number(csl.min), csl.max),
            kind: "EDIT",
          });
        }
        if (bsl.value !== csl.value) {
          out.push({
            id: `vol-slv-${slid}`, scope, path: slabPath, field: "Value",
            oldValue: String(bsl.value), newValue: String(csl.value), kind: "EDIT",
          });
        }
        // extraValues per slab
        {
          const bEV = (bs.extraValues ?? {})[slid] ?? {};
          const cEV = (cs.extraValues ?? {})[slid] ?? {};
          const labelByKey = new Map((cs.extraColumns ?? bs.extraColumns ?? []).map((c) => [c.key, c.label]));
          const keys = new Set([...Object.keys(bEV), ...Object.keys(cEV)]);
          for (const k of keys) {
            if (bEV[k] !== cEV[k]) {
              out.push({
                id: `vol-ev-${slid}-${k}`, scope, path: slabPath,
                field: labelByKey.get(k) ?? k,
                oldValue: bEV[k] ?? "(empty)", newValue: cEV[k] ?? "(empty)", kind: "EDIT",
              });
            }
          }
        }
        // multiSlabs values per column for this slab
        {
          const cols = new Set([
            ...Object.keys(bs.multiSlabs ?? {}),
            ...Object.keys(cs.multiSlabs ?? {}),
          ]);
          for (const col of cols) {
            const bVal = (bs.multiSlabs?.[col] ?? []).find((x) => x.id === slid)?.value;
            const cVal = (cs.multiSlabs?.[col] ?? []).find((x) => x.id === slid)?.value;
            if (bVal !== cVal) {
              out.push({
                id: `vol-ms-${slid}-${col}`, scope, path: slabPath, field: `${col} value`,
                oldValue: bVal !== undefined ? String(bVal) : "(empty)",
                newValue: cVal !== undefined ? String(cVal) : "(empty)",
                kind: "EDIT",
              });
            }
          }
        }
        const bRD = bsl.regionData ?? {};
        const cRD = csl.regionData ?? {};
        const codes = new Set([...Object.keys(bRD), ...Object.keys(cRD)]);
        for (const code of codes) {
          if (bRD[code] !== cRD[code]) {
            out.push({
              id: `vol-slrd-${slid}-${code}`, scope, path: slabPath, field: `${code} value`,
              oldValue: bRD[code] !== undefined ? String(bRD[code]) : "(master)",
              newValue: cRD[code] !== undefined ? String(cRD[code]) : "(master)",
              kind: "EDIT",
            });
          }
        }
        const bRR = bsl.regionRange ?? {};
        const cRR = csl.regionRange ?? {};
        const rcodes = new Set([...Object.keys(bRR), ...Object.keys(cRR)]);
        for (const code of rcodes) {
          if (JSON.stringify(bRR[code]) !== JSON.stringify(cRR[code])) {
            out.push({
              id: `vol-slrr-${slid}-${code}`, scope, path: slabPath, field: `${code} range`,
              oldValue: bRR[code] ? rangeLabel(bRR[code].min, bRR[code].max) : "(master)",
              newValue: cRR[code] ? rangeLabel(cRR[code].min, cRR[code].max) : "(master)",
              kind: "EDIT",
            });
          }
        }
      }
      for (const [slid, bsl] of baseSlabs) {
        if (!curSlabs.has(slid)) {
          out.push({
            id: `vol-sld-${slid}`, scope,
            path: `${ssPath} › ${rangeLabel(Number(bsl.min), bsl.max)}`,
            field: "Slab", kind: "DELETE",
          });
        }
      }
    }
    for (const [sid, bs] of baseSS) {
      if (!curSS.has(sid)) {
        out.push({ id: `vol-ssd-${sid}`, scope, path: `${compPath} › ${bs.title}`, field: "Sub-section", kind: "DELETE" });
      }
    }
  }
  for (const [cid, bc] of baseComps) {
    if (!curComps.has(cid)) {
      out.push({ id: `vol-cd-${cid}`, scope, path: bc.title, field: "Component", kind: "DELETE" });
    }
  }
  return out;
}