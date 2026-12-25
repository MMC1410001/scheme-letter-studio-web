import { useScheme } from "@/lib/scheme-store";
import { SECTIONS } from "@/lib/scheme-data";
import { useAllRegions } from "@/lib/all-regions";
import { cn } from "@/lib/utils";
import { FileText, Layers, Globe, Filter, Check, Lock } from "lucide-react";

export function SchemeSidebar() {
  const { activeSectionId, setSection, changes, cycle, selectedRegionCodes, setRegions } = useScheme();
  const REGIONS = useAllRegions();

  const toggleRegion = (code: string) => {
    if (code === "ALL") {
      setRegions([]);
      return;
    }
    const next = selectedRegionCodes.includes(code)
      ? selectedRegionCodes.filter((c) => c !== code)
      : [...selectedRegionCodes, code];
    setRegions(next);
  };

  const isAllIndia = selectedRegionCodes.length === 0;

  return (
    <aside className="w-72 shrink-0 bg-[#F8F9FA] border-r border-border flex flex-col overflow-hidden">
      <div className="p-4 border-b border-border bg-white">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-[10px] font-black text-muted-foreground uppercase tracking-widest">
            <Layers className="h-3 w-3 text-primary" />
            Current Cycle
          </div>
          <button className="text-[10px] font-bold text-primary hover:underline uppercase tracking-tight">
            Clone Previous
          </button>
        </div>
        <div className="text-xl font-black tracking-tight text-foreground flex items-center gap-2">
          {cycle}
          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-black uppercase">V2</span>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-3 space-y-6">
        <div className="space-y-3">
          <div className="px-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[10px] font-black text-muted-foreground uppercase tracking-widest">
              <Filter className="h-3 w-3" />
              Region Filter
            </div>
            {selectedRegionCodes.length > 0 && (
              <button
                onClick={() => setRegions([])}
                className="text-[9px] font-bold text-primary hover:underline uppercase"
              >
                Clear
              </button>
            )}
          </div>
          <div className="space-y-1">
            <button
              onClick={() => toggleRegion("ALL")}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-md text-[12px] font-bold transition-all",
                isAllIndia ? "bg-white border border-primary/20 text-primary shadow-sm" : "text-muted-foreground hover:bg-white/50"
              )}
            >
              <div className="flex items-center gap-2">
                <Globe className="h-3.5 w-3.5" />
                All India (Master)
              </div>
              {isAllIndia && <Check className="h-3 w-3" />}
            </button>

            <div className="pt-1 pb-1">
              <div className="px-3 text-[9px] font-bold text-muted-foreground/60 uppercase tracking-tighter mb-1">
                Regional Overrides
              </div>
              <div className="max-h-56 overflow-auto space-y-0.5 pr-1">
                {REGIONS.map((region) => (
                  <button
                    key={region.code}
                    onClick={() => toggleRegion(region.code)}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-1.5 rounded text-[11px] font-medium transition-all",
                      selectedRegionCodes.includes(region.code)
                        ? "bg-primary/5 text-primary"
                        : "text-muted-foreground hover:bg-white/50"
                    )}
                  >
                    <div className="flex flex-col items-start leading-tight">
                      <span>{region.name}</span>
                      <span className="text-[8px] opacity-60 uppercase">{region.zone}</span>
                    </div>
                    {selectedRegionCodes.includes(region.code) && <Check className="h-3 w-3" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="h-[1px] bg-border mx-2" />

        <div className="space-y-2">
          <div className="px-2 text-[10px] font-black text-muted-foreground uppercase tracking-widest">
            Scheme Structure
          </div>
          <nav className="flex flex-col gap-1">
            {SECTIONS.map((s) => {
              const sectionChanges = s.id === "value_slabs" ? changes.length : 0;
              const active = activeSectionId === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => s.active && setSection(s.id)}
                  disabled={!s.active}
                  className={cn(
                    "group flex flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition-all border",
                    active
                      ? "bg-white border-primary/20 shadow-sm"
                      : s.active
                        ? "text-muted-foreground hover:bg-white/50 border-transparent hover:border-border"
                        : "text-muted-foreground/50 border-transparent cursor-not-allowed"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {s.active ? (
                        <FileText className={cn("h-3.5 w-3.5", active ? "text-primary" : "text-muted-foreground")} />
                      ) : (
                        <Lock className="h-3 w-3 opacity-50" />
                      )}
                      <span className={cn("text-[12px] font-bold leading-none truncate", active ? "text-foreground" : "")}>
                        {s.label}
                      </span>
                    </div>
                    {sectionChanges > 0 && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] font-medium opacity-60">
                      {s.active ? "2 tables" : "Coming next round"}
                    </span>
                    {sectionChanges > 0 && (
                      <span className="text-[9px] font-black text-primary uppercase tracking-tighter">
                        {sectionChanges} Changes
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="p-4 mt-auto border-t border-border bg-white">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-[10px]">
            AS
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[12px] font-bold">Aarav Sharma</span>
            <span className="text-[10px] text-muted-foreground font-semibold">National Head</span>
          </div>
        </div>
        <div className="p-2 rounded-lg bg-primary/5 border border-primary/10">
          <div className="text-[11px] font-bold text-primary uppercase tracking-widest mb-1">Status</div>
          <div className="text-[12px] font-bold text-foreground">Awaiting Review</div>
        </div>
      </div>
    </aside>
  );
}