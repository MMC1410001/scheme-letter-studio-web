export interface Region {
  code: string;
  name: string;
  zone: string;
  parentRegionCode?: string;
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

export type SlabTableId = "gsr_to_cn_rupees" | "gsr_to_cn_percent";
export type SlabUnit = "RUPEES" | "PERCENT";

export interface ValueSlab {
  id: string;
  tableId: SlabTableId;
  order: number;
  gsrFrom: number;
  gsrTo: number | null; // null = open-ended (>= gsrFrom)
  value: number;
  unit: SlabUnit;
  regionData: Record<string, { value?: number }>; // per-region overrides
}

export interface RegionExtraSlab {
  id: string;
  tableId: SlabTableId;
  regionCode: string;
  gsrFrom: number;
  gsrTo: number | null;
  value: number;
}

export interface ChangeRecord {
  id: string;
  slabId?: string;
  tableId: SlabTableId;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  regionCode?: string;
  changedBy: { name: string; role: string };
  changeType: "OVERRIDE" | "EDIT" | "CREATE" | "DELETE" | "HIDE" | "UNHIDE";
  timestamp: string;
  label: string; // human-readable change summary
}

export interface Section {
  id: string;
  label: string;
  active: boolean; // false = placeholder for future rounds
}

export const SECTIONS: Section[] = [
  { id: "value_slabs", label: "Value Slabs", active: true },
  { id: "in_bill_emulsions", label: "In-Bill — Emulsions & Textures", active: false },
  { id: "in_bill_enamels", label: "In-Bill — Enamels & Wood", active: false },
  { id: "early_bird", label: "Early Bird", active: false },
  { id: "premium_scheme", label: "Premium Scheme", active: false },
  { id: "luxury_scheme", label: "Luxury Scheme", active: false },
  { id: "economy_scheme", label: "Economy Scheme", active: false },
  { id: "allwood", label: "Allwood", active: false },
  { id: "aerosol", label: "Aerosol", active: false },
];

const emptyRegionData = (): Record<string, { value?: number }> => ({});

// Seed values from the PDF.
export const SEED_SLABS: ValueSlab[] = [
  // GSR -> CN (Rupees) -- 6 slabs
  { id: "s_r1", tableId: "gsr_to_cn_rupees", order: 1, gsrFrom: 30000, gsrTo: 49999, value: 500, unit: "RUPEES", regionData: emptyRegionData() },
  { id: "s_r2", tableId: "gsr_to_cn_rupees", order: 2, gsrFrom: 50000, gsrTo: 74999, value: 800, unit: "RUPEES", regionData: emptyRegionData() },
  { id: "s_r3", tableId: "gsr_to_cn_rupees", order: 3, gsrFrom: 75000, gsrTo: 99999, value: 1200, unit: "RUPEES", regionData: emptyRegionData() },
  { id: "s_r4", tableId: "gsr_to_cn_rupees", order: 4, gsrFrom: 100000, gsrTo: 149999, value: 1600, unit: "RUPEES", regionData: emptyRegionData() },
  { id: "s_r5", tableId: "gsr_to_cn_rupees", order: 5, gsrFrom: 150000, gsrTo: 224999, value: 2000, unit: "RUPEES", regionData: emptyRegionData() },
  { id: "s_r6", tableId: "gsr_to_cn_rupees", order: 6, gsrFrom: 225000, gsrTo: 299999, value: 2500, unit: "RUPEES", regionData: emptyRegionData() },
  // GSR -> CN (Percent) -- 8 slabs
  { id: "s_p1", tableId: "gsr_to_cn_percent", order: 1, gsrFrom: 300000, gsrTo: 499999, value: 0.9, unit: "PERCENT", regionData: emptyRegionData() },
  { id: "s_p2", tableId: "gsr_to_cn_percent", order: 2, gsrFrom: 500000, gsrTo: 749999, value: 1.0, unit: "PERCENT", regionData: { MUM: { value: 5.0 }, BIH: { value: 3.0 } } },
  { id: "s_p3", tableId: "gsr_to_cn_percent", order: 3, gsrFrom: 750000, gsrTo: 999999, value: 1.15, unit: "PERCENT", regionData: emptyRegionData() },
  { id: "s_p4", tableId: "gsr_to_cn_percent", order: 4, gsrFrom: 1000000, gsrTo: 1499999, value: 1.25, unit: "PERCENT", regionData: emptyRegionData() },
  { id: "s_p5", tableId: "gsr_to_cn_percent", order: 5, gsrFrom: 1500000, gsrTo: 1999999, value: 1.35, unit: "PERCENT", regionData: emptyRegionData() },
  { id: "s_p6", tableId: "gsr_to_cn_percent", order: 6, gsrFrom: 2000000, gsrTo: 2499999, value: 1.45, unit: "PERCENT", regionData: emptyRegionData() },
  { id: "s_p7", tableId: "gsr_to_cn_percent", order: 7, gsrFrom: 2500000, gsrTo: 3999999, value: 1.55, unit: "PERCENT", regionData: emptyRegionData() },
  { id: "s_p8", tableId: "gsr_to_cn_percent", order: 8, gsrFrom: 4000000, gsrTo: null, value: 1.65, unit: "PERCENT", regionData: emptyRegionData() },
];

export const SEED_EXTRA_SLABS: RegionExtraSlab[] = [];

export function formatINR(n: number): string {
  return n.toLocaleString("en-IN");
}

export function formatGSRRange(from: number, to: number | null): string {
  if (to === null) return `≥ ${formatINR(from)}`;
  return `${formatINR(from)} – ${formatINR(to)}`;
}

export function formatSlabValue(value: number, unit: SlabUnit): string {
  if (unit === "RUPEES") return `₹${formatINR(value)}`;
  return `${value.toFixed(2)}%`;
}