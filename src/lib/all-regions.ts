import { REGIONS } from "./scheme-data";
import { REGIONS as INBILL_REGIONS } from "./inbill-data";
import { useScheme as useInbill } from "./inbill-store";

export function useAllRegions() {
  const custom = useInbill((s) => s.customRegions);
  return [...REGIONS, ...custom];
}

export function useAllInbillRegions() {
  const custom = useInbill((s) => s.customRegions);
  return [...INBILL_REGIONS, ...custom];
}
