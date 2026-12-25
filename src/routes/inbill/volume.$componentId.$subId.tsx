import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useExtraSchemes, type SubSection } from "@/lib/extra-schemes-store";
import { useAllInbillRegions } from "@/lib/all-regions";
import { EditableNumber } from "@/components/scheme/EditableNumber";
import { RegionMultiSelect } from "@/components/scheme/RegionMultiSelect";
import { cn } from "@/lib/utils";
import { ChevronLeft, Save, Search, Globe, RotateCcw, Zap } from "lucide-react";

export const Route = createFileRoute("/inbill/volume/$componentId/$subId")({
  component: VolumeRegionalPage,
  validateSearch: (s: Record<string, unknown>) => ({
    focus: typeof s.focus === "string" ? (s.focus as string) : undefined,
  }),
});

type BulkField = "value" | "volMin" | "volMax";

function VolumeRegionalPage() {
  const { componentId, subId } = Route.useParams();
  const { focus } = Route.useSearch();
  const REGIONS = useAllInbillRegions();
  const {
    volume,
    overrideVolSlabRegion,
    overrideVolSlabRange,
  } = useExtraSchemes();

  const component = volume.components.find((c) => c.id === componentId);
  const ss: SubSection | undefined = component?.subsections.find((x) => x.id === subId);

  const [search, setSearch] = useState("");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [activeSlabId, setActiveSlabId] = useState<string | null>(focus ?? null);
  const [bulkValue, setBulkValue] = useState("");
  const [bulkField, setBulkField] = useState<BulkField>("value");

  const visibleSlabs = useMemo(() => {
    if (!ss) return [];
    if (focus) {
      const only = ss.slabs.find((s) => s.id === focus);
      return only ? [only] : ss.slabs;
    }
    return ss.slabs;
  }, [ss, focus]);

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

  if (!component || !ss) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#F3F3F3] flex-col gap-3">
        <p className="text-sm text-muted-foreground">Sub-section not found.</p>
        <Link
          to="/inbill"
          className="text-[12px] font-bold text-primary inline-flex items-center gap-1"
        >
          <ChevronLeft className="h-3 w-3" /> Back
        </Link>
      </div>
    );
  }

  const isSingle = !!focus && visibleSlabs.length === 1;

  const totalOverrides =
    visibleSlabs.reduce((n, sl) => n + Object.keys(sl.regionData ?? {}).length, 0) +
    visibleSlabs.reduce((n, sl) => n + Object.keys(sl.regionRange ?? {}).length, 0);

  const fmtSlabRange = (min: number, max: number | null) =>
    max === null ? `≥ ${min}` : `${min} – ${max}`;

  const isText = ss.valueKind === "rupees_per_bag";
  const valueSuffix = ss.valueKind === "percent" ? "%" : undefined;
  const valuePrefix = ss.valueKind === "rupees_fixed" ? "₹" : undefined;
  const valueLabel =
    ss.valueKind === "percent"
      ? "CN %"
      : ss.valueKind === "rupees_fixed"
      ? "CN (₹)"
      : ss.valueKind === "rupees_per_bag"
      ? "CN / bag"
      : "Value";
  const supportsValueBulk = !isText && ss.valueKind !== "multi_percent";

  const needsSlab = true;

  const applyBulk = () => {
    if (!activeSlabId) return;
    const sl = ss.slabs.find((x) => x.id === activeSlabId);
    if (!sl) return;
    if (bulkField === "value") {
      if (!supportsValueBulk) return;
      if (bulkValue.trim() === "") return;
      const n = Number(bulkValue);
      if (Number.isNaN(n)) return;
      const master = typeof sl.value === "number" ? sl.value : Number(sl.value);
      filteredRegions.forEach((r) => {
        overrideVolSlabRegion(componentId, subId, sl.id, r.code, n === master ? null : n);
      });
      setBulkValue("");
      return;
    }
    if (bulkValue.trim() === "") return;
    const n = Number(bulkValue);
    if (Number.isNaN(n)) return;
    filteredRegions.forEach((r) => {
      const cur = sl.regionRange?.[r.code];
      const effMin = cur?.min ?? Number(sl.min);
      const effMax = cur?.max ?? sl.max;
      const nextMin = bulkField === "volMin" ? n : effMin;
      const nextMax = bulkField === "volMax" ? n : effMax;
      if (nextMin === Number(sl.min) && nextMax === sl.max) {
        overrideVolSlabRange(componentId, subId, sl.id, r.code, null);
      } else {
        overrideVolSlabRange(componentId, subId, sl.id, r.code, { min: nextMin, max: nextMax });
      }
    });
    setBulkValue("");
  };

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
              Volume Slabs Overrides
            </span>
            <h1 className="text-[15px] font-bold text-foreground leading-none">
              {component.title}
              <span className="ml-2 text-[11px] font-bold text-muted-foreground">
                {ss.title} · {isSingle ? `slab ${fmtSlabRange(Number(visibleSlabs[0].min), visibleSlabs[0].max)}` : `${ss.slabs.length} slabs`}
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
            <span className="text-muted-foreground"> · {valueLabel} per Vol slab</span>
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
                {supportsValueBulk && <option value="value">{valueLabel}</option>}
                <option value="volMin">Vol Min</option>
                <option value="volMax">Vol Max</option>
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
              <input
                value={bulkValue}
                onChange={(e) => setBulkValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") applyBulk(); }}
                placeholder="value"
                className="h-7 w-24 text-[12px] font-bold tabular-nums text-right border border-[#D1D1D1] rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary px-2"
              />
              <button
                onClick={applyBulk}
                disabled={!activeSlabId || bulkValue.trim() === ""}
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
            <tr className="sticky top-0 z-50 h-7">
              <th className="excel-row-header !bg-[#E6E6E6]">#</th>
              <th className="excel-header-cell w-10 !bg-[#E6E6E6]">
                <Globe className="h-3 w-3 mx-auto" />
              </th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold min-w-[180px]">
                REGION NAME
              </th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold w-40">
                ZONE / CODE
              </th>
              {visibleSlabs.map((sl) => (
                <SlabHeaderGroup
                  key={sl.id}
                  sl={sl}
                  valueLabel={valueLabel}
                  unitLabel={ss.unitLabel ?? "Vol"}
                  active={activeSlabId === sl.id}
                  onSelect={() => setActiveSlabId(sl.id)}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRegions.map((region, i) => {
              const anyOv = visibleSlabs.some(
                (sl) =>
                  sl.regionData?.[region.code] !== undefined ||
                  sl.regionRange?.[region.code] !== undefined
              );
              return (
                <tr key={region.code} className="hover:bg-[#EBF1DE] transition-colors group">
                  <td className="excel-row-header tabular-nums sticky left-0 z-40 !border-r-[#D1D1D1]">
                    {i + 1}
                  </td>
                  <td className="excel-cell text-center">
                    {anyOv && <div className="h-2 w-2 rounded-full bg-primary mx-auto" />}
                  </td>
                  <td className="excel-cell px-3 text-[13px] font-semibold text-[#333]">
                    {region.name}
                  </td>
                  <td className="excel-cell px-3 text-[#666] text-[11px]">
                    {region.zone} / {region.code}
                  </td>
                  {visibleSlabs.map((sl) => {
                    const valOverride = sl.regionData?.[region.code];
                    const valOverridden = valOverride !== undefined;
                    const masterValNum = typeof sl.value === "number" ? sl.value : Number(sl.value);
                    const masterValStr = typeof sl.value === "string" ? sl.value : String(sl.value);
                    const rangeOverride = sl.regionRange?.[region.code];
                    const rangeOverridden = !!rangeOverride;
                    const effMin = rangeOverride?.min ?? Number(sl.min);
                    const effMax = rangeOverride?.max ?? sl.max;
                    const commitRange = (min: number, max: number | null) => {
                      if (min === Number(sl.min) && max === sl.max) {
                        overrideVolSlabRange(componentId, subId, sl.id, region.code, null);
                      } else {
                        overrideVolSlabRange(componentId, subId, sl.id, region.code, { min, max });
                      }
                    };
                    const activeCls = activeSlabId === sl.id ? "!bg-primary/[0.03]" : "";
                    return (
                      <RangeAndValueCells
                        key={sl.id}
                        effMin={effMin}
                        effMax={effMax}
                        masterValNum={masterValNum}
                        masterValStr={masterValStr}
                        valueOverride={valOverride}
                        isText={isText}
                        valuePrefix={valuePrefix}
                        valueSuffix={valueSuffix}
                        rangeOverridden={rangeOverridden}
                        valOverridden={valOverridden}
                        activeCls={activeCls}
                        onMin={(v) => commitRange(v ?? 0, effMax)}
                        onMax={(v) => commitRange(effMin, v)}
                        onValue={(v) => {
                          if (v === null) {
                            overrideVolSlabRegion(componentId, subId, sl.id, region.code, null);
                          } else if (isText) {
                            const s = String(v);
                            if (s === masterValStr) {
                              overrideVolSlabRegion(componentId, subId, sl.id, region.code, null);
                            } else {
                              overrideVolSlabRegion(componentId, subId, sl.id, region.code, s);
                            }
                          } else {
                            const n = Number(v);
                            if (n === masterValNum) {
                              overrideVolSlabRegion(componentId, subId, sl.id, region.code, null);
                            } else {
                              overrideVolSlabRegion(componentId, subId, sl.id, region.code, n);
                            }
                          }
                        }}
                        onResetRange={() =>
                          overrideVolSlabRange(componentId, subId, sl.id, region.code, null)
                        }
                        onResetValue={() =>
                          overrideVolSlabRegion(componentId, subId, sl.id, region.code, null)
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
          <span>Slabs: {ss.slabs.length}</span>
          <span>Regions: {filteredRegions.length}</span>
        </div>
        <div className="flex items-center gap-4 text-white text-[10px]">
          <span className="opacity-80">{component.title} · {ss.title}</span>
        </div>
      </footer>
    </div>
  );
}

function SlabHeaderGroup({
  sl,
  valueLabel,
  unitLabel,
  active,
  onSelect,
}: {
  sl: { id: string; min: number; max: number | null; value: number | string };
  valueLabel: string;
  unitLabel: string;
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
        <div className="text-[9px] leading-tight">{unitLabel} MIN</div>
        <div className="text-[8px] font-medium text-muted-foreground">{sl.min}</div>
      </th>
      <th className={base} onClick={onSelect} title={`Master ${master}`}>
        <div className="text-[9px] leading-tight">{unitLabel} MAX</div>
        <div className="text-[8px] font-medium text-muted-foreground">
          {sl.max === null ? "∞" : sl.max}
        </div>
      </th>
      <th className={cn(base, "w-24")} onClick={onSelect}>
        <div className="text-[9px] leading-tight">{valueLabel}</div>
        <div className="text-[8px] font-medium text-muted-foreground truncate px-1">
          {String(sl.value)}
        </div>
      </th>
    </>
  );
}

function RangeAndValueCells({
  effMin,
  effMax,
  masterValNum,
  masterValStr,
  valueOverride,
  isText,
  valuePrefix,
  valueSuffix,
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
  masterValNum: number;
  masterValStr: string;
  valueOverride: number | string | undefined;
  isText: boolean;
  valuePrefix?: string;
  valueSuffix?: string;
  rangeOverridden: boolean;
  valOverridden: boolean;
  activeCls: string;
  onMin: (v: number | null) => void;
  onMax: (v: number | null) => void;
  onValue: (v: number | string | null) => void;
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
          "excel-cell p-0 focus-within:z-40 focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset relative group/valc",
          activeCls,
          valOverridden && "!bg-primary/[0.05]"
        )}
      >
        {isText ? (
          <TextValueInput
            value={valOverridden ? String(valueOverride) : masterValStr}
            overridden={valOverridden}
            onCommit={(v) => onValue(v)}
          />
        ) : (
          <EditableNumber
            value={valOverridden ? Number(valueOverride) : masterValNum}
            onCommit={(v) => onValue(v)}
            prefix={valuePrefix}
            suffix={valueSuffix}
            className={cn(
              "[&_input]:font-bold",
              valOverridden
                ? "[&_input]:text-primary [&_input]:font-black"
                : "[&_input]:text-muted-foreground"
            )}
          />
        )}
        {valOverridden && (
          <button
            onClick={onResetValue}
            className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover/valc:opacity-100 p-0.5 text-muted-foreground hover:text-foreground"
            title="Reset value to master"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </td>
    </>
  );
}

function TextValueInput({
  value,
  overridden,
  onCommit,
}: {
  value: string;
  overridden: boolean;
  onCommit: (v: string) => void;
}) {
  return (
    <input
      defaultValue={value}
      key={value}
      onBlur={(e) => {
        if (e.target.value !== value) onCommit(e.target.value);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") {
          (e.target as HTMLInputElement).value = value;
          (e.target as HTMLInputElement).blur();
        }
      }}
      className={cn(
        "w-full h-full px-2 text-[11px] bg-transparent focus:outline-none focus:ring-2 focus:ring-primary focus:ring-inset font-bold",
        overridden ? "text-primary" : "text-[#333]"
      )}
    />
  );
}