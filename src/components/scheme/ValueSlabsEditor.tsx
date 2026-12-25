import { useScheme } from "@/lib/scheme-store";
import { useAllRegions } from "@/lib/all-regions";
import { SlabTable } from "./SlabTable";
import { VersionBar } from "./VersionBar";
import { cn } from "@/lib/utils";
import { useMemo, useCallback } from "react";

export function ValueSlabsEditor() {
  const { selectedRegionCodes, setRegions } = useScheme();
  const REGIONS = useAllRegions();

  const region = useMemo(() => {
    if (selectedRegionCodes.length === 1) {
      return REGIONS.find((r) => r.code === selectedRegionCodes[0]) ?? null;
    }
    return null;
  }, [selectedRegionCodes, REGIONS]);

  const isAllIndia = selectedRegionCodes.length === 0;
  const multi = selectedRegionCodes.length > 1;

  const onScopeChange = useCallback(
    (codes: string[]) => setRegions(codes),
    [setRegions],
  );

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      <VersionBar
        tableId="value_slabs"
        defaultTitle="Value Slabs — Master"
        onScopeChange={onScopeChange}
      />
      <div className="px-4 py-2 border-b border-border bg-[#F8F9FA] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">
              Super Category
            </span>
            <h1 className="text-sm font-black text-foreground">Value Slabs</h1>
          </div>
          <div className="h-8 w-[1px] bg-border mx-2" />
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">
              Viewing Context
            </span>
            <span
              className={cn(
                "text-[12px] font-bold flex items-center gap-1.5",
                isAllIndia ? "text-success" : "text-primary"
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", isAllIndia ? "bg-success" : "bg-primary")} />
              {region
                ? `${region.name} Overrides`
                : multi
                  ? `${selectedRegionCodes.length} Regions Selected`
                  : "All India Master"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-4 bg-muted/20">
        <SlabTable
          tableId="gsr_to_cn_rupees"
          title="GSR → CN (₹)"
          subtitle="Fixed-value slabs"
        />
        <SlabTable
          tableId="gsr_to_cn_percent"
          title="GSR → CN %"
          subtitle="Percentage slabs"
        />
      </div>
    </div>
  );
}