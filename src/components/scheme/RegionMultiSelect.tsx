import { useMemo, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAllRegions } from "@/lib/all-regions";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, Search, X } from "lucide-react";

interface Props {
  selected: string[]; // region codes
  onChange: (codes: string[]) => void;
}

export function RegionMultiSelect({ selected, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const REGIONS = useAllRegions();

  const zones = useMemo(() => {
    const map = new Map<string, typeof REGIONS>();
    for (const r of REGIONS) {
      if (!map.has(r.zone)) map.set(r.zone, []);
      map.get(r.zone)!.push(r);
    }
    return Array.from(map.entries());
  }, [REGIONS]);

  const filteredZones = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return zones;
    return zones
      .map(([z, rs]) => {
        if (z.toLowerCase().includes(t)) return [z, rs] as const;
        const f = rs.filter(
          (r) => r.name.toLowerCase().includes(t) || r.code.toLowerCase().includes(t)
        );
        return [z, f] as const;
      })
      .filter(([, rs]) => rs.length > 0);
  }, [zones, q]);

  const selectedSet = new Set(selected);

  const zoneState = (regions: typeof REGIONS) => {
    const count = regions.filter((r) => selectedSet.has(r.code)).length;
    if (count === 0) return "none";
    if (count === regions.length) return "all";
    return "some";
  };

  const toggleRegion = (code: string) => {
    const next = new Set(selectedSet);
    if (next.has(code)) next.delete(code);
    else next.add(code);
    onChange(Array.from(next));
  };

  const toggleZone = (regions: typeof REGIONS) => {
    const state = zoneState(regions);
    const next = new Set(selectedSet);
    if (state === "all") {
      regions.forEach((r) => next.delete(r.code));
    } else {
      regions.forEach((r) => next.add(r.code));
    }
    onChange(Array.from(next));
  };

  const label =
    selected.length === 0
      ? "All India"
      : selected.length === 1
        ? REGIONS.find((r) => r.code === selected[0])?.name ?? selected[0]
        : `${selected.length} regions selected`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "h-9 min-w-[240px] inline-flex items-center justify-between gap-2 px-3 rounded-md border border-[#D1D1D1] bg-white text-[12px] font-bold text-[#333] hover:bg-[#F8F9FA] transition-colors"
          )}
        >
          <span className="flex items-center gap-2 truncate">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full shrink-0",
                selected.length === 0 ? "bg-success" : "bg-primary"
              )}
            />
            <span className="truncate">{label}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="p-0 w-[320px]" align="start">
        <div className="p-2 border-b border-border">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search zones or regions..."
              className="w-full h-8 pl-8 pr-7 text-[12px] bg-[#F3F3F3] rounded focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {q && (
              <button
                onClick={() => setQ("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 px-1 text-[10px] font-bold text-muted-foreground">
            <span>{selected.length} selected</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onChange(REGIONS.map((r) => r.code))}
                className="hover:text-primary"
              >
                Select all
              </button>
              <span>·</span>
              <button
                onClick={() => onChange([])}
                className="hover:text-primary"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
        <div className="max-h-[360px] overflow-auto py-1">
          {filteredZones.map(([zone, regions]) => {
            const state = zoneState(regions);
            return (
              <div key={zone} className="mb-0.5">
                <button
                  onClick={() => toggleZone(regions)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#333] hover:bg-[#F3F3F3]"
                >
                  <span
                    className={cn(
                      "h-3.5 w-3.5 rounded-sm border flex items-center justify-center shrink-0",
                      state === "all" && "bg-primary border-primary",
                      state === "some" && "bg-primary/40 border-primary",
                      state === "none" && "border-[#D1D1D1] bg-white"
                    )}
                  >
                    {state === "all" && <Check className="h-2.5 w-2.5 text-white" />}
                    {state === "some" && <div className="h-1.5 w-1.5 bg-white rounded-[1px]" />}
                  </span>
                  <span className="flex-1 text-left">{zone}</span>
                  <span className="text-[9px] font-bold text-muted-foreground">
                    {regions.filter((r) => selectedSet.has(r.code)).length}/{regions.length}
                  </span>
                </button>
                {regions.filter((r) => !r.parentRegionCode).map((r) => {
                  const checked = selectedSet.has(r.code);
                  const depots = regions.filter((d) => d.parentRegionCode === r.code);
                  return (
                    <div key={r.code}>
                      <button
                        onClick={() => toggleRegion(r.code)}
                        className="w-full flex items-center gap-2 pl-9 pr-3 py-1.5 text-[12px] hover:bg-[#F3F3F3] text-left"
                      >
                        <span
                          className={cn(
                            "h-3.5 w-3.5 rounded-sm border flex items-center justify-center shrink-0",
                            checked ? "bg-primary border-primary" : "border-[#D1D1D1] bg-white"
                          )}
                        >
                          {checked && <Check className="h-2.5 w-2.5 text-white" />}
                        </span>
                        <span className={cn("flex-1", checked && "font-bold")}>{r.name}</span>
                        <span className="text-[10px] font-bold text-muted-foreground">{r.code}</span>
                      </button>
                      {depots.map((d) => {
                        const dChecked = selectedSet.has(d.code);
                        return (
                          <button
                            key={d.code}
                            onClick={() => toggleRegion(d.code)}
                            className="w-full flex items-center gap-2 pl-14 pr-3 py-1 text-[11px] hover:bg-[#F3F3F3] text-left"
                          >
                            <span
                              className={cn(
                                "h-3 w-3 rounded-sm border flex items-center justify-center shrink-0",
                                dChecked ? "bg-primary border-primary" : "border-[#D1D1D1] bg-white"
                              )}
                            >
                              {dChecked && <Check className="h-2 w-2 text-white" />}
                            </span>
                            <span className="text-[9px] opacity-50">└</span>
                            <span className={cn("flex-1", dChecked && "font-bold")}>{d.name}</span>
                            <span className="text-[9px] font-bold text-muted-foreground uppercase">Depot</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            );
          })}
          {filteredZones.length === 0 && (
            <div className="px-3 py-6 text-center text-[12px] text-muted-foreground italic">
              No matches
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}