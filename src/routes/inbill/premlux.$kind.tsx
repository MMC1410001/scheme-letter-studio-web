import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useExtraSchemes } from "@/lib/extra-schemes-store";
import { useAllInbillRegions } from "@/lib/all-regions";
import { EditableNumber } from "@/components/scheme/EditableNumber";
import { RegionMultiSelect } from "@/components/scheme/RegionMultiSelect";
import { cn } from "@/lib/utils";
import { ChevronLeft, Save, Search, Globe, RotateCcw, Zap, Plus, X } from "lucide-react";

export const Route = createFileRoute("/inbill/premlux/$kind")({
  component: PremLuxRegionalPage,
  validateSearch: (s: Record<string, unknown>) => ({
    focus: typeof s.focus === "string" ? (s.focus as string) : undefined,
  }),
});

function PremLuxRegionalPage() {
  const { kind } = Route.useParams();
  const { focus } = Route.useSearch();
  const REGIONS = useAllInbillRegions();
  const navigate = useNavigate({ from: "/inbill/premlux/$kind" });
  const k = (kind === "luxury" ? "luxury" : "premium") as "premium" | "luxury";
  const {
    premium,
    luxury,
    overridePremLuxSlabRegion,
    overridePremLuxDate,
    overridePremLuxSlabRange,
  } = useExtraSchemes();
  const data = k === "premium" ? premium : luxury;

  const [search, setSearch] = useState("");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const focusIds = useMemo(
    () => (focus ? focus.split(",").map((x: string) => x.trim()).filter(Boolean) : []),
    [focus]
  );
  const [activeSlabId, setActiveSlabId] = useState<string | null>(focusIds[0] ?? null);
  const [bulkValue, setBulkValue] = useState("");
  type BulkField = "cn" | "dateFrom" | "dateTo" | "volMin" | "volMax";
  const [bulkField, setBulkField] = useState<BulkField>("cn");
  const [bulkDate, setBulkDate] = useState("");

  const visibleSlabs = useMemo(() => {
    if (focusIds.length > 0) {
      const set = new Set(focusIds);
      const matched = data.slabs.filter((s) => set.has(s.id));
      if (matched.length > 0) return matched;
    }
    return data.slabs;
  }, [data, focusIds]);

  const focusActive = focusIds.length > 0 && visibleSlabs.length < data.slabs.length;

  const setFocus = (ids: string[]) => {
    const next = ids.length > 0 ? ids.join(",") : undefined;
    navigate({ search: (prev: Record<string, unknown>) => ({ ...prev, focus: next }), replace: true });
  };
  const toggleSlab = (id: string) => {
    const base = focusActive ? visibleSlabs.map((s) => s.id) : [];
    const set = new Set(base);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    setFocus(Array.from(set));
  };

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
  }, [search, selectedCodes]);

  const isSingle = focusActive && visibleSlabs.length === 1;

  const totalOverrides =
    visibleSlabs.reduce((n, sl) => n + Object.keys(sl.regionData ?? {}).length, 0) +
    visibleSlabs.reduce((n, sl) => n + Object.keys(sl.regionRange ?? {}).length, 0) +
    (focus ? 0 : Object.keys(data.regionDateRange ?? {}).length);

  const fmtSlabRange = (min: number, max: number | null) =>
    max === null ? `≥ ${min}` : `${min} – ${max}`;

  const needsSlab = bulkField === "cn" || bulkField === "volMin" || bulkField === "volMax";
  const needsDate = bulkField === "dateFrom" || bulkField === "dateTo";

  const applyBulk = () => {
    if (needsDate) {
      if (!bulkDate) return;
      filteredRegions.forEach((r) => {
        const cur = data.regionDateRange?.[r.code];
        const effFrom = cur?.[0] ?? data.dateRange[0];
        const effTo = cur?.[1] ?? data.dateRange[1];
        const nextFrom = bulkField === "dateFrom" ? bulkDate : effFrom;
        const nextTo = bulkField === "dateTo" ? bulkDate : effTo;
        if (nextFrom === data.dateRange[0] && nextTo === data.dateRange[1]) {
          overridePremLuxDate(k, r.code, null);
        } else {
          overridePremLuxDate(k, r.code, [nextFrom, nextTo]);
        }
      });
      setBulkDate("");
      return;
    }
    if (!activeSlabId || bulkValue.trim() === "") return;
    const n = Number(bulkValue);
    if (Number.isNaN(n)) return;
    const sl = data.slabs.find((x) => x.id === activeSlabId);
    if (!sl) return;
    if (bulkField === "cn") {
      filteredRegions.forEach((r) => {
        overridePremLuxSlabRegion(k, sl.id, r.code, n === Number(sl.value) ? null : n);
      });
    } else {
      filteredRegions.forEach((r) => {
        const cur = sl.regionRange?.[r.code];
        const effMin = cur?.min ?? Number(sl.min);
        const effMax = cur?.max ?? sl.max;
        const nextMin = bulkField === "volMin" ? n : effMin;
        const nextMax = bulkField === "volMax" ? n : effMax;
        if (nextMin === Number(sl.min) && nextMax === sl.max) {
          overridePremLuxSlabRange(k, sl.id, r.code, null);
        } else {
          overridePremLuxSlabRange(k, sl.id, r.code, { min: nextMin, max: nextMax });
        }
      });
    }
    setBulkValue("");
  };

  const title = k === "premium" ? "Premium Scheme" : "Luxury Scheme";

  return (
    <div className="h-screen bg-[#F3F3F3] flex flex-col font-sans select-none overflow-hidden">
      <header className="h-14 bg-white border-b border-[#D1D1D1] flex items-center justify-between px-6 shrink-0 z-50">
        <div className="flex items-center gap-6">
          <Link
            to="/inbill"
            className="p-2 hover:bg-[#F3F3F3] rounded-full text-[#333] transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">
              {title} Overrides
            </span>
            <h1 className="text-[15px] font-bold text-foreground leading-none">
              {data.dateRange[0]} → {data.dateRange[1]}
              <span className="ml-2 text-[11px] font-bold text-muted-foreground">
                {isSingle
                  ? `slab ${fmtSlabRange(Number(visibleSlabs[0].min), visibleSlabs[0].max)}`
                  : `${data.slabs.length} slabs`}
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {totalOverrides > 0 && (
            <div className="text-[11px] font-bold text-primary px-2.5 py-1 rounded-full bg-primary/5 border border-primary/10">
              {totalOverrides} region {totalOverrides === 1 ? "override" : "overrides"}
            </div>
          )}
          <Link
            to="/inbill"
            className="flex items-center gap-2 px-5 py-2 bg-primary text-white rounded-lg text-[13px] font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
          >
            <Save className="h-4 w-4" /> Save &amp; Commit
          </Link>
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
            <span className="text-muted-foreground"> · CN % per Vol slab</span>
          </div>
          {filteredRegions.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0 pl-3 border-l border-[#D1D1D1]">
              <Zap className="h-3 w-3 text-primary" />
              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Set all in
              </span>
              <select
                value={bulkField}
                onChange={(e) => setBulkField(e.target.value as BulkField)}
                className="h-7 text-[11px] font-bold border border-[#D1D1D1] rounded px-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="cn">CN %</option>
                <option value="volMin">Vol Min</option>
                <option value="volMax">Vol Max</option>
                <option value="dateFrom">Date From</option>
                <option value="dateTo">Date To</option>
              </select>
              {needsSlab && (isSingle ? (
                <span className="h-7 inline-flex items-center text-[11px] font-bold text-primary px-2 rounded bg-primary/5 border border-primary/20">
                  {fmtSlabRange(Number(visibleSlabs[0].min), visibleSlabs[0].max)}
                </span>
              ) : (
                <select
                  value={activeSlabId ?? ""}
                  onChange={(e) => setActiveSlabId(e.target.value || null)}
                  className="h-7 text-[11px] font-bold border border-[#D1D1D1] rounded px-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">Pick slab…</option>
                  {visibleSlabs.map((sl) => (
                    <option key={sl.id} value={sl.id}>
                      {fmtSlabRange(Number(sl.min), sl.max)}
                    </option>
                  ))}
                </select>
              ))}
              {needsDate ? (
                <input
                  type="date"
                  value={bulkDate}
                  onChange={(e) => setBulkDate(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyBulk();
                  }}
                  className="h-7 text-[11px] font-bold tabular-nums border border-[#D1D1D1] rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary px-2"
                />
              ) : (
                <div className="relative">
                <input
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyBulk();
                  }}
                  placeholder={bulkField === "cn" ? "%" : "value"}
                  className="h-7 w-20 text-[12px] font-bold tabular-nums text-right border border-[#D1D1D1] rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary pl-2 pr-5"
                />
                {bulkField === "cn" && (
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground pointer-events-none">
                    %
                  </span>
                )}
                </div>
              )}
              <button
                onClick={applyBulk}
                disabled={
                  needsDate
                    ? !bulkDate
                    : !activeSlabId || bulkValue.trim() === ""
                }
                className="h-7 px-3 rounded bg-primary text-white text-[11px] font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
              >
                Apply to {filteredRegions.length}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border-b border-[#D1D1D1] flex items-center gap-2 px-4 py-1.5 shrink-0 overflow-x-auto">
        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground shrink-0">
          Slabs in view
        </span>
        {data.slabs.map((sl) => {
          const on = !focusActive || visibleSlabs.some((v) => v.id === sl.id);
          const label = sl.max === null ? `≥ ${sl.min}` : `${sl.min}–${sl.max}`;
          return (
            <button
              key={sl.id}
              onClick={() => toggleSlab(sl.id)}
              className={cn(
                "shrink-0 inline-flex items-center gap-1 h-6 px-2 rounded-full border text-[10px] font-bold uppercase tracking-tight transition-colors",
                on
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:bg-muted"
              )}
              title={on ? "Hide this slab" : "Show this slab"}
            >
              {on ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
              {label}
            </button>
          );
        })}
        {focusActive && (
          <button
            onClick={() => setFocus([])}
            className="shrink-0 ml-auto text-[10px] font-black uppercase tracking-widest text-primary hover:underline"
          >
            Show all {data.slabs.length}
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto bg-[#F3F3F3]">
        <table className="excel-grid w-full">
          <thead>
            <tr className="sticky top-0 z-50 h-6">
              <th className="excel-row-header !bg-[#E6E6E6]"></th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-10"></th>
              <th className="excel-header-cell !bg-[#E6E6E6] min-w-[180px]">A</th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-40">B</th>
              {!isSingle && (
                <th className="excel-header-cell !bg-[#E6E6E6] w-56" colSpan={2}>
                  C
                </th>
              )}
              {visibleSlabs.map((_, i) => (
                <th
                  key={i}
                  className="excel-header-cell !bg-[#E6E6E6]"
                  colSpan={3}
                >
                  {String.fromCharCode((isSingle ? 67 : 68) + i)}
                </th>
              ))}
            </tr>
            <tr className="sticky top-[24px] z-50 h-7">
              <th className="excel-row-header !bg-[#E6E6E6]">#</th>
              <th className="excel-header-cell w-10">
                <Globe className="h-3 w-3 mx-auto" />
              </th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">
                REGION NAME
              </th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">
                ZONE / CODE
              </th>
              {!isSingle && (
                <>
                  <th className="excel-header-cell text-center text-[#333] font-bold w-32">
                    DATE FROM
                  </th>
                  <th className="excel-header-cell text-center text-[#333] font-bold w-32">
                    DATE TO
                  </th>
                </>
              )}
              {visibleSlabs.map((sl) => (
                <SlabHeaderGroup
                  key={sl.id}
                  sl={sl}
                  active={activeSlabId === sl.id}
                  onSelect={() => setActiveSlabId(sl.id)}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRegions.map((region, i) => {
              const dateOverride = data.regionDateRange?.[region.code];
              const effFrom = dateOverride?.[0] ?? data.dateRange[0];
              const effTo = dateOverride?.[1] ?? data.dateRange[1];
              const dateOverridden = !!dateOverride;
              return (
                <tr key={region.code} className="hover:bg-[#EBF1DE] transition-colors group">
                  <td className="excel-row-header tabular-nums sticky left-0 z-40 !border-r-[#D1D1D1]">
                    {i + 1}
                  </td>
                  <td className="excel-cell text-center">
                    <LayoutDot region={region.code} data={data} />
                  </td>
                  <td className="excel-cell px-3 text-[13px] font-semibold text-[#333]">
                    {region.name}
                  </td>
                  <td className="excel-cell px-3 text-[#666] text-[11px]">
                    {region.zone} / {region.code}
                  </td>
                  {!isSingle && (
                    <>
                      <td
                        className={cn(
                          "excel-cell p-0 relative",
                          dateOverridden && "!bg-primary/[0.04]"
                        )}
                      >
                        <input
                          type="date"
                          value={effFrom}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (v === data.dateRange[0] && effTo === data.dateRange[1]) {
                              overridePremLuxDate(k, region.code, null);
                            } else {
                              overridePremLuxDate(k, region.code, [v, effTo]);
                            }
                          }}
                          className={cn(
                            "w-full h-full px-2 text-[11px] tabular-nums bg-transparent focus:outline-none focus:ring-2 focus:ring-primary focus:ring-inset",
                            dateOverridden ? "font-black text-primary" : "text-muted-foreground"
                          )}
                        />
                      </td>
                      <td
                        className={cn(
                          "excel-cell p-0 relative",
                          dateOverridden && "!bg-primary/[0.04]"
                        )}
                      >
                        <input
                          type="date"
                          value={effTo}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (effFrom === data.dateRange[0] && v === data.dateRange[1]) {
                              overridePremLuxDate(k, region.code, null);
                            } else {
                              overridePremLuxDate(k, region.code, [effFrom, v]);
                            }
                          }}
                          className={cn(
                            "w-full h-full px-2 text-[11px] tabular-nums bg-transparent focus:outline-none focus:ring-2 focus:ring-primary focus:ring-inset",
                            dateOverridden ? "font-black text-primary" : "text-muted-foreground"
                          )}
                        />
                        {dateOverridden && (
                          <button
                            onClick={() => overridePremLuxDate(k, region.code, null)}
                            className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-0.5 text-muted-foreground hover:text-foreground"
                            title="Reset dates to master"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        )}
                      </td>
                    </>
                  )}
                  {visibleSlabs.map((sl) => {
                    const valOverride = sl.regionData?.[region.code];
                    const valOverridden = valOverride !== undefined;
                    const value = valOverridden ? Number(valOverride) : Number(sl.value);
                    const rangeOverride = sl.regionRange?.[region.code];
                    const rangeOverridden = !!rangeOverride;
                    const effMin = rangeOverride?.min ?? Number(sl.min);
                    const effMax = rangeOverride?.max ?? sl.max;
                    const commitRange = (min: number, max: number | null) => {
                      if (min === Number(sl.min) && max === sl.max) {
                        overridePremLuxSlabRange(k, sl.id, region.code, null);
                      } else {
                        overridePremLuxSlabRange(k, sl.id, region.code, { min, max });
                      }
                    };
                    const activeCls = activeSlabId === sl.id ? "!bg-primary/[0.03]" : "";
                    return (
                      <RangeAndValueCells
                        key={sl.id}
                        effMin={effMin}
                        effMax={effMax}
                        value={value}
                        rangeOverridden={rangeOverridden}
                        valOverridden={valOverridden}
                        activeCls={activeCls}
                        onMin={(v) => commitRange(v ?? 0, effMax)}
                        onMax={(v) => commitRange(effMin, v)}
                        onValue={(v) => {
                          if (v === null || v === Number(sl.value)) {
                            overridePremLuxSlabRegion(k, sl.id, region.code, null);
                          } else {
                            overridePremLuxSlabRegion(k, sl.id, region.code, v);
                          }
                        }}
                        onResetRange={() =>
                          overridePremLuxSlabRange(k, sl.id, region.code, null)
                        }
                        onResetValue={() =>
                          overridePremLuxSlabRegion(k, sl.id, region.code, null)
                        }
                      />
                    );
                  })}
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
          <span>Overrides: {totalOverrides}</span>
          <span>Slabs: {data.slabs.length}</span>
          <span>Regions: {filteredRegions.length}</span>
        </div>
        <div className="flex items-center gap-4 text-white text-[10px]">
          <span className="opacity-80">
            {data.dateRange[0]} → {data.dateRange[1]}
          </span>
        </div>
      </footer>
    </div>
  );
}

function LayoutDot({
  region,
  data,
}: {
  region: string;
  data: {
    slabs: {
      regionData?: Record<string, number | string>;
      regionRange?: Record<string, { min: number; max: number | null }>;
    }[];
    regionDateRange?: Record<string, [string, string]>;
  };
}) {
  const any =
    !!data.regionDateRange?.[region] ||
    data.slabs.some(
      (sl) => sl.regionData?.[region] !== undefined || sl.regionRange?.[region] !== undefined
    );
  if (!any) return null;
  return <div className="h-2 w-2 rounded-full bg-primary mx-auto" title="Has overrides" />;
}

function SlabHeaderGroup({
  sl,
  active,
  onSelect,
}: {
  sl: { id: string; min: number; max: number | null; value: number | string };
  active: boolean;
  onSelect: () => void;
}) {
  const master = sl.max === null ? `≥ ${sl.min}` : `${sl.min} – ${sl.max}`;
  const base = cn(
    "excel-header-cell text-center text-[#333] font-bold cursor-pointer hover:bg-[#DDE7CB] w-24",
    active && "!bg-primary/10 text-primary"
  );
  return (
    <>
      <th className={base} onClick={onSelect} title={`Master ${master}`}>
        <div className="text-[9px] leading-tight">VOL MIN</div>
        <div className="text-[8px] font-medium text-muted-foreground">{sl.min}</div>
      </th>
      <th className={base} onClick={onSelect} title={`Master ${master}`}>
        <div className="text-[9px] leading-tight">VOL MAX</div>
        <div className="text-[8px] font-medium text-muted-foreground">
          {sl.max === null ? "∞" : sl.max}
        </div>
      </th>
      <th className={cn(base, "w-20")} onClick={onSelect}>
        <div className="text-[9px] leading-tight">CN %</div>
        <div className="text-[8px] font-medium text-muted-foreground">{Number(sl.value)}%</div>
      </th>
    </>
  );
}

function RangeAndValueCells({
  effMin,
  effMax,
  value,
  rangeOverridden,
  valOverridden,
  activeCls,
  onMin,
  onMax,
  onValue,
  onResetRange,
  onResetValue,
}: {
  effMin: number;
  effMax: number | null;
  value: number;
  rangeOverridden: boolean;
  valOverridden: boolean;
  activeCls: string;
  onMin: (v: number | null) => void;
  onMax: (v: number | null) => void;
  onValue: (v: number | null) => void;
  onResetRange: () => void;
  onResetValue: () => void;
}) {
  return (
    <>
      <td
        className={cn(
          "excel-cell p-0 focus-within:z-40 focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset relative",
          activeCls,
          rangeOverridden && "!bg-primary/[0.05]"
        )}
      >
        <EditableNumber
          value={effMin}
          onCommit={onMin}
          className={cn(
            "[&_input]:font-bold",
            rangeOverridden
              ? "[&_input]:text-primary [&_input]:font-black"
              : "[&_input]:text-muted-foreground"
          )}
        />
      </td>
      <td
        className={cn(
          "excel-cell p-0 focus-within:z-40 focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset relative group/maxc",
          activeCls,
          rangeOverridden && "!bg-primary/[0.05]"
        )}
      >
        {effMax === null ? (
          <button
            onClick={() => onMax(effMin + 99)}
            className="w-full h-full px-2 text-[11px] font-bold text-primary text-center"
            title="Set upper bound"
          >
            ≥ {effMin}
          </button>
        ) : (
          <EditableNumber
            value={effMax}
            onCommit={onMax}
            className={cn(
              "[&_input]:font-bold",
              rangeOverridden
                ? "[&_input]:text-primary [&_input]:font-black"
                : "[&_input]:text-muted-foreground"
            )}
          />
        )}
        {rangeOverridden && (
          <button
            onClick={onResetRange}
            className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-0.5 text-muted-foreground hover:text-foreground"
            title="Reset range to master"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </td>
      <td
        className={cn(
          "excel-cell p-0 focus-within:z-40 focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset relative",
          activeCls
        )}
      >
        <EditableNumber
          value={value}
          onCommit={onValue}
          suffix="%"
          className={cn(
            "[&_input]:font-bold",
            valOverridden
              ? "[&_input]:text-primary [&_input]:font-black"
              : "[&_input]:text-muted-foreground"
          )}
        />
        {valOverridden && (
          <button
            onClick={onResetValue}
            className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-0.5 text-muted-foreground hover:text-foreground"
            title="Reset value to master"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </td>
    </>
  );
}