import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useScheme, effectiveValue, isOverridden, isInherited } from "@/lib/scheme-store";
import {
  formatGSRRange,
  formatSlabValue,
  formatINR,
} from "@/lib/scheme-data";
import { EditableNumber } from "@/components/scheme/EditableNumber";
import { RegionMultiSelect } from "@/components/scheme/RegionMultiSelect";
import { useAllRegions } from "@/lib/all-regions";
import { cn } from "@/lib/utils";
import { ChevronLeft, Save, Search, Globe, RotateCcw, Zap } from "lucide-react";

export const Route = createFileRoute("/scheme/values/$slabId")({
  component: RegionalSlabPage,
});

function RegionalSlabPage() {
  const { slabId } = Route.useParams();
  const { slabs, overrideRegionValue } = useScheme();
  const router = useRouter();
  const REGIONS = useAllRegions();
  const slab = slabs.find((s) => s.id === slabId);
  const [search, setSearch] = useState("");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [bulkValue, setBulkValue] = useState<string>("");

  const filteredRegions = useMemo(() => {
    const sel = new Set(selectedCodes);
    return REGIONS.filter((r) => {
      if (sel.size > 0 && !sel.has(r.code)) return false;
      if (!search) return true;
      const t = search.toLowerCase();
      return (
        r.name.toLowerCase().includes(t) ||
        r.code.toLowerCase().includes(t) ||
        r.zone.toLowerCase().includes(t)
      );
    });
  }, [search, selectedCodes, REGIONS]);

  if (!slab) {
    return (
      <div className="h-screen flex items-center justify-center bg-muted/20">
        <div className="text-center">
          <div className="text-sm font-bold mb-2">Slab not found</div>
          <Link to="/scheme" className="text-primary text-sm underline">
            Back to editor
          </Link>
        </div>
      </div>
    );
  }

  const isPercent = slab.unit === "PERCENT";
  const overrideCount = Object.keys(slab.regionData).length;

  const applyBulk = () => {
    if (bulkValue.trim() === "") return;
    const n = Number(bulkValue);
    if (Number.isNaN(n)) return;
    filteredRegions.forEach((r) => {
      if (n === slab.value) {
        overrideRegionValue(slab.id, r.code, null);
      } else {
        overrideRegionValue(slab.id, r.code, n);
      }
    });
    setBulkValue("");
  };

  return (
    <div className="h-screen bg-[#F3F3F3] flex flex-col font-sans select-none overflow-hidden">
      <header className="h-14 bg-white border-b border-[#D1D1D1] flex items-center justify-between px-6 shrink-0 z-50">
        <div className="flex items-center gap-6">
          <button
            onClick={() => router.history.back()}
            className="p-2 hover:bg-[#F3F3F3] rounded-full text-[#333] transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">
              Billing Overrides
            </span>
            <h1 className="text-[15px] font-bold text-foreground leading-none">
              Value Slabs / {formatGSRRange(slab.gsrFrom, slab.gsrTo)}
              <span className="ml-2 text-[11px] font-bold text-muted-foreground">
                Master {formatSlabValue(slab.value, slab.unit)}
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {overrideCount > 0 && (
            <div className="text-[11px] font-bold text-primary px-2.5 py-1 rounded-full bg-primary/5 border border-primary/10">
              {overrideCount} region {overrideCount === 1 ? "override" : "overrides"}
            </div>
          )}
          <button
            onClick={() => router.history.back()}
            className="flex items-center gap-2 px-5 py-2 bg-primary text-white rounded-lg text-[13px] font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
          >
            <Save className="h-4 w-4" /> Save &amp; Commit
          </button>
        </div>
      </header>

      <div className="bg-white border-b border-[#D1D1D1] flex items-center shrink-0">
        <div className="px-3 py-2 border-r border-[#D1D1D1] flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
            Scope
          </span>
          <RegionMultiSelect selected={selectedCodes} onChange={setSelectedCodes} />
        </div>
        <div className="w-56 border-r border-[#D1D1D1] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search within scope..."
            className="w-full h-10 pl-10 pr-4 bg-transparent text-[13px] focus:outline-none"
          />
        </div>
        <div className="flex-1 flex items-center px-4 gap-3 min-w-0">
          <span className="italic font-serif text-[14px] text-[#666] font-bold">fx</span>
          <div className="h-4 w-[1px] bg-[#D1D1D1]" />
          <div className="text-[12px] text-[#333] font-medium truncate">
            {selectedCodes.length === 0
              ? `All India — ${filteredRegions.length} regions`
              : `${filteredRegions.length} of ${selectedCodes.length} in scope`}
            <span className="text-muted-foreground"> · CN {isPercent ? "%" : "₹"} for {formatGSRRange(slab.gsrFrom, slab.gsrTo)}</span>
          </div>
          {filteredRegions.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0 pl-3 border-l border-[#D1D1D1]">
              <Zap className="h-3 w-3 text-primary" />
              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Set all
              </span>
              <div className="relative">
                {!isPercent && (
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground pointer-events-none">₹</span>
                )}
                <input
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyBulk();
                  }}
                  placeholder={formatSlabValue(slab.value, slab.unit)}
                  className={cn(
                    "h-7 w-24 text-[12px] font-bold tabular-nums text-right border border-[#D1D1D1] rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary",
                    !isPercent ? "pl-5 pr-2" : "pl-2 pr-5"
                  )}
                />
                {isPercent && (
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground pointer-events-none">%</span>
                )}
              </div>
              <button
                onClick={applyBulk}
                disabled={bulkValue.trim() === ""}
                className="h-7 px-3 rounded bg-primary text-white text-[11px] font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
              >
                Apply to {filteredRegions.length}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-[#F3F3F3]">
        <table className="excel-grid w-full">
          <thead>
            <tr className="sticky top-0 z-50 h-6">
              <th className="excel-row-header !bg-[#E6E6E6]"></th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-10"></th>
              <th className="excel-header-cell !bg-[#E6E6E6] min-w-[140px]">A</th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-48">B</th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-40">C</th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-16">D</th>
            </tr>
            <tr className="sticky top-[24px] z-50 h-7">
              <th className="excel-row-header !bg-[#E6E6E6]">#</th>
              <th className="excel-header-cell w-10">
                <Globe className="h-3 w-3 mx-auto" />
              </th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">REGION NAME</th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">ZONE / CODE</th>
              <th className="excel-header-cell text-center text-[#333] font-bold">
                {isPercent ? "CN %" : "CN ₹"}
              </th>
              <th className="excel-header-cell"></th>
            </tr>
          </thead>
          <tbody>
            {filteredRegions.map((region, i) => {
              const overridden = isOverridden(slab, region.code);
              const inherited = isInherited(slab, region.code, region.parentRegionCode);
              const value = effectiveValue(slab, region.code, region.parentRegionCode);
              return (
                <tr key={region.code} className="hover:bg-[#EBF1DE] transition-colors group">
                  <td className="excel-row-header tabular-nums sticky left-0 z-40 !border-r-[#D1D1D1]">
                    {i + 1}
                  </td>
                  <td className="excel-cell text-center">
                    {overridden && (
                      <div
                        className="h-2 w-2 rounded-full bg-primary mx-auto"
                        title="Overridden from master"
                      />
                    )}
                  </td>
                  <td className="excel-cell px-3 text-[13px] font-semibold text-[#333]">
                    {region.name}
                    {inherited && (
                      <span className="ml-2 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                        inherited
                      </span>
                    )}
                  </td>
                  <td className="excel-cell px-3 text-[#666] text-[11px]">
                    {region.zone} / {region.code}
                  </td>
                  <td className="excel-cell p-0 focus-within:z-40 focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset">
                    <EditableNumber
                      value={value}
                      onCommit={(v) => {
                        if (v === null || v === slab.value) {
                          // null or equal to master = clear override
                          overrideRegionValue(slab.id, region.code, null);
                        } else {
                          overrideRegionValue(slab.id, region.code, v);
                        }
                      }}
                      prefix={isPercent ? undefined : "₹"}
                      suffix={isPercent ? "%" : undefined}
                      className={cn("[&_input]:font-bold", overridden ? "[&_input]:text-primary [&_input]:font-black" : "[&_input]:text-muted-foreground")}
                    />
                  </td>
                  <td className="excel-cell text-center">
                    {overridden && (
                      <button
                        onClick={() => overrideRegionValue(slab.id, region.code, null)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-foreground"
                        title="Reset to master"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <footer className="h-6 bg-primary border-t border-[#D1D1D1] flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-4 text-white text-[10px] font-medium">
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
            Ready
          </div>
          <div className="h-3 w-[1px] bg-white/20" />
          <span>Master: {formatSlabValue(slab.value, slab.unit)}</span>
          <span>Overrides: {overrideCount}</span>
          <span>Count: {filteredRegions.length}</span>
        </div>
        <div className="flex items-center gap-4 text-white text-[10px]">
          <span className="opacity-80">GSR ≥ ₹{formatINR(slab.gsrFrom)}</span>
        </div>
      </footer>
    </div>
  );
}