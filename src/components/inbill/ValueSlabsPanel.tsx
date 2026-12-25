import { useEffect } from "react";
import { useScheme as useInbill } from "@/lib/inbill-store";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { ValueSlabsEditor } from "@/components/scheme/ValueSlabsEditor";

export function ValueSlabsPanel() {
  const inbillRegions = useInbill((s) => s.selectedRegionCodes);
  const setSlabRegions = useSlabs((s) => s.setRegions);

  useEffect(() => {
    setSlabRegions(inbillRegions);
  }, [inbillRegions, setSlabRegions]);

  return <ValueSlabsEditor />;
}
