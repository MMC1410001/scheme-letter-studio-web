export type RegionScope = "ALL_28" | string[];

export interface InBillPeriod {
  id: string;
  label: string;
  dateRange: [string, string];
}

export type InBillPeriodValues = Record<string, number>;

export interface InBillRow {
  id: string;
  blockId: string;
  category: string;
  subtype: "Interior" | "Exterior" | "All";
  product: string;
  p1_10: number;
  p11_20: number;
  p21_30: number;
  inbillPeriods?: InBillPeriod[];
  periodValues?: InBillPeriodValues;
  regionScope: RegionScope;
  regionData: Record<string, InBillPeriodValues>;
  billingFrequency?: 'SEGMENTED' | 'MONTHLY';
  note?: string;
}

export const LEGACY_INBILL_PERIODS: InBillPeriod[] = [
  { id: "p1_10", label: "1–10th", dateRange: ["2026-04-01", "2026-04-10"] },
  { id: "p11_20", label: "11–20th", dateRange: ["2026-04-11", "2026-04-20"] },
  { id: "p21_30", label: "21–30th", dateRange: ["2026-04-21", "2026-04-30"] },
];

export const DEFAULT_INBILL_PERIOD: InBillPeriod = {
  id: "p1_10",
  label: "CN %",
  dateRange: ["2026-04-01", "2026-04-30"],
};

export const legacyPeriodIds = new Set(LEGACY_INBILL_PERIODS.map((p) => p.id));

export function getInBillPeriods(row: Pick<InBillRow, "inbillPeriods" | "billingFrequency">): InBillPeriod[] {
  if (row.inbillPeriods?.length) return row.inbillPeriods;
  if (row.billingFrequency === "SEGMENTED") return LEGACY_INBILL_PERIODS;
  return [DEFAULT_INBILL_PERIOD];
}

export function getInBillValue(row: InBillRow, periodId: string): number {
  const custom = row.periodValues?.[periodId];
  if (custom !== undefined) return Number(custom) || 0;
  if (periodId === "p1_10") return Number(row.p1_10) || 0;
  if (periodId === "p11_20") return Number(row.p11_20) || 0;
  if (periodId === "p21_30") return Number(row.p21_30) || 0;
  return 0;
}

export function getRegionInBillValue(row: InBillRow, regionCode: string, periodId: string): number {
  return Number(row.regionData?.[regionCode]?.[periodId] ?? getInBillValue(row, periodId)) || 0;
}

export function makeInBillPeriodValuePatch(row: InBillRow, periodId: string, value: number): Partial<InBillRow> {
  const periodValues = { ...(row.periodValues ?? {}), [periodId]: value };
  if (periodId === "p1_10" || periodId === "p11_20" || periodId === "p21_30") {
    return { [periodId]: value, periodValues } as Partial<InBillRow>;
  }
  return { periodValues };
}

export function newInBillPeriod(existingCount: number): InBillPeriod {
  return {
    id: `pc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    label: `Column ${existingCount + 1}`,
    dateRange: ["2026-04-01", "2026-04-30"],
  };
}

export interface Block {
  id: string;
  label: string;
  group: string;
  kind: BlockKind;
  active: boolean;
}

export type BlockKind =
  | "inbill"
  | "value_slabs"
  | "early_bird"
  | "premium"
  | "seasonal"
  | "luxury"
  | "volume_slabs"
  | "images";

export interface ChangeRecord {
  id: string;
  rowId: string;
  blockId: string;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  changedBy: { name: string; role: string };
  changeType: "OVERRIDE" | "FORCED" | "EDIT" | "CREATE" | "DELETE";
  timestamp: string;
  reason?: string;
}

export const BLOCKS: Block[] = [
  { id: "01_emulsions",     label: "Emulsions & Textures", group: "In-Bill",       kind: "inbill",        active: true  },
  { id: "02_enamels",       label: "Enamels & Wood",       group: "In-Bill",       kind: "inbill",        active: true  },
  { id: "03_waterproofing", label: "Waterproofing",        group: "In-Bill",       kind: "inbill",        active: true  },
  { id: "10_value_slabs",   label: "GSR → CN",             group: "Value Slabs",   kind: "value_slabs",   active: true  },
  { id: "20_early_bird",    label: "Early Bird",           group: "Early Bird",    kind: "early_bird",    active: true  },
  { id: "30_premium",       label: "Premium Scheme",       group: "Premium",       kind: "premium",       active: true  },
  { id: "40_seasonal",      label: "Seasonal Scheme",      group: "Seasonal",      kind: "seasonal",      active: true  },
  { id: "50_luxury",        label: "Luxury Scheme",        group: "Luxury",        kind: "luxury",        active: true  },
  { id: "60_volume_slabs",  label: "Volume Slabs",         group: "Volume Slabs",  kind: "volume_slabs",  active: true  },
  { id: "70_images",        label: "Scheme Images",        group: "Images",        kind: "images",        active: true  },
];

export const CATEGORIES = [
  "Luxury Emulsions",
  "Premium Emulsions",
  "Economy Emulsions",
  "Designer Finish",
  "Exterior Textures",
  "Enamels",
  "Distempers",
  "Wood Finishes",
  "Waterproofing",
];

export const PRODUCTS: Record<string, string[]> = {
  "Luxury Emulsions": [
    "One Pure Legend",
    "One Pure Elegance Soft",
    "One Pure Elegance Matte",
    "One Pure Elegance Shine",
    "One Pure Weather Pro",
    "One True Vision",
  ],
  "Premium Emulsions": [
    "Calista Ever Stay",
    "Calista Silk",
    "Weather Coat Premium",
    "Weather Coat Anti-Dust",
    "Premium Acrylic Emulsion",
  ],
  "Economy Emulsions": [
    "Tractor Emulsion",
    "Tractor Acrylic",
    "Utsav Emulsion",
  ],
  "Designer Finish": [
    "Royale Play Metallic",
    "Royale Play Stucco",
    "Designer Pearl",
  ],
  "Exterior Textures": [
    "Texture Stone",
    "Texture Sand",
    "Texture Travertino",
    "Texture Dune",
  ],
  Enamels: [
    "Synthetic Enamel Glossy",
    "Synthetic Enamel Satin",
    "Hi-Gloss Enamel",
    "Quick Dry Enamel",
  ],
  Distempers: ["Distemper Acrylic", "Distemper Super", "Distemper UNO"],
  "Wood Finishes": [
    "Melamine Gold",
    "PU Premium",
    "PU Matte",
    "Wood Stain Walnut",
    "Wood Stain Teak",
  ],
  Waterproofing: [
    "Damp Block",
    "Roof Shield",
    "Inner Wall Shield",
    "Crack Seal",
    "Bathroom Waterproofer",
  ],
};

export const ALL_PRODUCTS = Object.values(PRODUCTS).flat();

export interface Region {
  code: string;
  name: string;
  zone: string;
  parentRegionCode?: string; // present => this is a depot under that region
}

export const REGIONS: Region[] = [
  { code: "BIH", name: "Bihar (N&S)", zone: "EAST ZONE" },
  { code: "JHK", name: "Jharkhand", zone: "EAST ZONE" },
  { code: "KOL", name: "Kolkata", zone: "EAST ZONE" },
  { code: "KOLD", name: "Kolkata Depots", zone: "EAST ZONE" },
  { code: "NE", name: "North East", zone: "EAST ZONE" },
  { code: "ODI", name: "Odisha", zone: "EAST ZONE" },
  { code: "WB", name: "West Bengal", zone: "EAST ZONE" },
  { code: "MPE", name: "MP East", zone: "CENTRAL ZONE" },
  { code: "MPW", name: "MP West", zone: "CENTRAL ZONE" },
  { code: "UPC", name: "UP Central", zone: "CENTRAL ZONE" },
  { code: "UPE", name: "UP East", zone: "CENTRAL ZONE" },
  { code: "UPW", name: "UP West", zone: "CENTRAL ZONE" },
  { code: "DEL", name: "Delhi", zone: "NORTH ZONE" },
  { code: "HAR", name: "Haryana", zone: "NORTH ZONE" },
  { code: "PUN", name: "Punjab", zone: "NORTH ZONE" },
  { code: "RAJ", name: "Rajasthan", zone: "NORTH ZONE" },
  { code: "JK", name: "J&K", zone: "NORTH ZONE" },
  { code: "HP", name: "Himachal", zone: "NORTH ZONE" },
  { code: "UTK", name: "Uttarakhand", zone: "NORTH ZONE" },
  { code: "MUM", name: "Mumbai", zone: "WEST ZONE" },
  { code: "PUN_M", name: "Pune", zone: "WEST ZONE" },
  { code: "GUJ", name: "Gujarat", zone: "WEST ZONE" },
  { code: "MAH", name: "Rest of Maharashtra", zone: "WEST ZONE" },
  { code: "KAR", name: "Karnataka", zone: "SOUTH ZONE" },
  { code: "TN", name: "Tamil Nadu", zone: "SOUTH ZONE" },
  { code: "KER", name: "Kerala", zone: "SOUTH ZONE" },
  { code: "AP", name: "Andhra Pradesh", zone: "SOUTH ZONE" },
  { code: "TEL", name: "Telangana", zone: "SOUTH ZONE" },
];


const initRegionData = (p1: number, p2: number, p3: number) => {
  const data: Record<string, InBillPeriodValues> = {};
  REGIONS.forEach((r) => {
    data[r.code] = { p1_10: p1, p11_20: p2, p21_30: p3 };
  });
  return data;
};

export const SEED_ROWS: InBillRow[] = [
  // Luxury Emulsions - Interior
  { id: "r1_1", blockId: "01_emulsions", category: "Luxury Emulsions", subtype: "Interior", product: "One Pure Legend", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 14, p11_20: 14, p21_30: 14, regionData: initRegionData(14, 14, 14) },
  { id: "r1_2", blockId: "01_emulsions", category: "Luxury Emulsions", subtype: "Interior", product: "One Pure Elegance", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 14, p11_20: 14, p21_30: 14, regionData: initRegionData(14, 14, 14) },
  { id: "r1_3", blockId: "01_emulsions", category: "Luxury Emulsions", subtype: "Interior", product: "One Pure Elegance Soft", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 14, p11_20: 14, p21_30: 14, regionData: initRegionData(14, 14, 14) },
  { id: "r1_4", blockId: "01_emulsions", category: "Luxury Emulsions", subtype: "Interior", product: "One Pure Elegance Matte", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 14, p11_20: 14, p21_30: 14, regionData: initRegionData(14, 14, 14) },
  { id: "r1_5", blockId: "01_emulsions", category: "Luxury Emulsions", subtype: "Interior", product: "One Pure Elegance Shine", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 14, p11_20: 14, p21_30: 14, regionData: initRegionData(14, 14, 14) },

  // Luxury Emulsions - Exterior
  { id: "r2_1", blockId: "01_emulsions", category: "Luxury Emulsions", subtype: "Exterior", product: "One True Vision", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 11, p11_20: 11, p21_30: 11, regionData: initRegionData(11, 11, 11) },
  { id: "r2_2", blockId: "01_emulsions", category: "Luxury Emulsions", subtype: "Exterior", product: "One True Look", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 11, p11_20: 11, p21_30: 11, regionData: initRegionData(11, 11, 11) },
  { id: "r2_3", blockId: "01_emulsions", category: "Luxury Emulsions", subtype: "Exterior", product: "One True Flex", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 11, p11_20: 11, p21_30: 11, regionData: initRegionData(11, 11, 11) },
  { id: "r2_4", blockId: "01_emulsions", category: "Luxury Emulsions", subtype: "Exterior", product: "One True Life", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 11, p11_20: 11, p21_30: 11, regionData: initRegionData(11, 11, 11) },

  // Premium Emulsions
  { id: "r3_1", blockId: "01_emulsions", category: "Premium Emulsions", subtype: "Interior", product: "Calista Ever Stay", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 10, p11_20: 10, p21_30: 10, regionData: initRegionData(10, 10, 10) },
  { id: "r4_1", blockId: "01_emulsions", category: "Premium Emulsions", subtype: "Interior", product: "Calista Ever Wash", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 9, p11_20: 9, p21_30: 9, regionData: initRegionData(9, 9, 9) },
  { id: "r4_2", blockId: "01_emulsions", category: "Premium Emulsions", subtype: "Interior", product: "Calista Ever Wash Shine", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 9, p11_20: 9, p21_30: 9, regionData: initRegionData(9, 9, 9) },

  // Textures
  { id: "r8_1", blockId: "02_textures", category: "Exterior Textures", subtype: "All", product: "One Explore 15", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 19, p11_20: 19, p21_30: 19, regionData: initRegionData(19, 19, 19) },

  // Enamels
  { id: "r9_1", blockId: "03_enamels", category: "Enamels", subtype: "All", product: "One Aerosol", regionScope: "ALL_28", billingFrequency: "MONTHLY", p1_10: 10, p11_20: 10, p21_30: 10, regionData: initRegionData(10, 10, 10) },
];
