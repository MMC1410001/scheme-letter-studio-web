import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useExtraSchemes } from "@/lib/extra-schemes-store";
import { useAllInbillRegions } from "@/lib/all-regions";
import { EditableNumber } from "@/components/scheme/EditableNumber";
import { RegionMultiSelect } from "@/components/scheme/RegionMultiSelect";
import { cn } from "@/lib/utils";
import { ChevronLeft, Save, Search, Globe, RotateCcw, Zap, Gift } from "lucide-react";

export const Route = createFileRoute("/inbill/seasonal")({
  component: SeasonalRegionalPage,
  validateSearch: (s: Record<string, unknown>) => ({
    focus: typeof s.focus === "string" ? (s.focus as string) : undefined,
  }),
});

type BulkField = "gsr" | "gift" | "dateFrom" | "dateTo";

function SeasonalRegionalPage() {
  const { focus } = Route.useSearch();
  const REGIONS = useAllInbillRegions();
  const {
    seasonal,
    setSeasonal,
    updateGiftTier,
    overrideSeasonalDate,
    overrideSeasonalTierGsr,
    overrideSeasonalTierGift,
  } = useExtraSchemes();

  const [search, setSearch] = useState("");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [activeTierId, setActiveTierId] = useState<string | null>(focus ?? null);
  const [bulkField, setBulkField] = useState<BulkField>("gsr");
  const [bulkValue, setBulkValue] = useState("");
  const [bulkDate, setBulkDate] = useState("");

  const visibleTiers = useMemo(() => {
    if (focus) {
      const only = seasonal.tiers.find((t) => t.id === focus);
      return only ? [only] : seasonal.tiers;
    }
    return seasonal.tiers;
  }, [seasonal, focus]);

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

  const isSingle = !!focus && visibleTiers.length === 1;

  const totalOverrides =
    visibleTiers.reduce(
      (n, t) =>
        n +
        Object.keys(t.regionGsr ?? {}).length +
        Object.keys(t.regionGift ?? {}).length,
      0
    ) + (focus ? 0 : Object.keys(seasonal.regionDateRange ?? {}).length);

  const needsTier = bulkField === "gsr" || bulkField === "gift";
  const needsDate = bulkField === "dateFrom" || bulkField === "dateTo";

  const applyBulk = () => {
    if (needsDate) {
      if (!bulkDate) return;
      filteredRegions.forEach((r) => {
        const cur = seasonal.regionDateRange?.[r.code];
        const effFrom = cur?.[0] ?? seasonal.dateRange[0];
        const effTo = cur?.[1] ?? seasonal.dateRange[1];
        const nextFrom = bulkField === "dateFrom" ? bulkDate : effFrom;
        const nextTo = bulkField === "dateTo" ? bulkDate : effTo;
        if (nextFrom === seasonal.dateRange[0] && nextTo === seasonal.dateRange[1]) {
          overrideSeasonalDate(r.code, null);
        } else {
          overrideSeasonalDate(r.code, [nextFrom, nextTo]);
        }
      });
      setBulkDate("");
      return;
    }
    if (!activeTierId) return;
    const tier = seasonal.tiers.find((t) => t.id === activeTierId);
    if (!tier) return;
    if (bulkField === "gsr") {
      if (bulkValue.trim() === "") return;
      const n = Number(bulkValue);
      if (Number.isNaN(n)) return;
      filteredRegions.forEach((r) => {
        overrideSeasonalTierGsr(tier.id, r.code, n === tier.minGsr ? null : n);
      });
      setBulkValue("");
    } else if (bulkField === "gift") {
      if (bulkValue.trim() === "") return;
      filteredRegions.forEach((r) => {
        overrideSeasonalTierGift(tier.id, r.code, bulkValue === tier.gift ? null : bulkValue);
      });
      setBulkValue("");
    }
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
              Seasonal Overrides
            </span>
            <h1 className="text-[15px] font-bold text-foreground leading-none">
              <input
                value={seasonal.title}
                onChange={(e) => setSeasonal({ title: e.target.value })}
                className="bg-transparent border-b border-transparent hover:border-border focus:border-primary focus:outline-none font-bold text-[15px] w-[260px]"
              />
              <span className="ml-2 text-[11px] font-bold text-muted-foreground">
                {isSingle
                  ? `tier ≥ ₹${visibleTiers[0].minGsr.toLocaleString()}`
                  : `${seasonal.tiers.length} tiers`}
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

      {/* Master date editor strip */}
      <div className="bg-white border-b border-[#D1D1D1] px-6 py-2 flex items-center gap-4 shrink-0">
        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
          Master dates
        </span>
        <input
          type="date"
          value={seasonal.dateRange[0]}
          onChange={(e) => setSeasonal({ dateRange: [e.target.value, seasonal.dateRange[1]] })}
          className="h-7 text-[12px] font-bold tabular-nums border border-[#D1D1D1] rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary px-2"
        />
        <span className="text-muted-foreground">→</span>
        <input
          type="date"
          value={seasonal.dateRange[1]}
          onChange={(e) => setSeasonal({ dateRange: [seasonal.dateRange[0], e.target.value] })}
          className="h-7 text-[12px] font-bold tabular-nums border border-[#D1D1D1] rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary px-2"
        />
        <div className="h-4 w-[1px] bg-[#D1D1D1]" />
        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
          Intro
        </span>
        <input
          value={seasonal.intro}
          onChange={(e) => setSeasonal({ intro: e.target.value })}
          className="flex-1 h-7 text-[12px] border border-[#D1D1D1] rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary px-2"
        />
      </div>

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
            <span className="text-muted-foreground"> · GSR / Gift / Dates per region</span>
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
                <option value="gsr">GSR ≥</option>
                <option value="gift">Gift</option>
                <option value="dateFrom">Date From</option>
                <option value="dateTo">Date To</option>
              </select>
              {needsTier && (isSingle ? (
                <span className="h-7 inline-flex items-center text-[11px] font-bold text-primary px-2 rounded bg-primary/5 border border-primary/20">
                  ≥ ₹{visibleTiers[0].minGsr.toLocaleString()}
                </span>
              ) : (
                <select
                  value={activeTierId ?? ""}
                  onChange={(e) => setActiveTierId(e.target.value || null)}
                  className="h-7 text-[11px] font-bold border border-[#D1D1D1] rounded px-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">Pick tier…</option>
                  {visibleTiers.map((t) => (
                    <option key={t.id} value={t.id}>
                      ≥ ₹{t.minGsr.toLocaleString()}
                    </option>
                  ))}
                </select>
              ))}
              {needsDate ? (
                <input
                  type="date"
                  value={bulkDate}
                  onChange={(e) => setBulkDate(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") applyBulk(); }}
                  className="h-7 text-[11px] font-bold tabular-nums border border-[#D1D1D1] rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary px-2"
                />
              ) : (
                <input
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") applyBulk(); }}
                  placeholder={bulkField === "gsr" ? "₹" : "gift…"}
                  className="h-7 w-40 text-[12px] font-bold tabular-nums border border-[#D1D1D1] rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary px-2"
                />
              )}
              <button
                onClick={applyBulk}
                disabled={
                  needsDate
                    ? !bulkDate
                    : !activeTierId || bulkValue.trim() === ""
                }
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
              {visibleTiers.map((t) => (
                <TierHeaderGroup
                  key={t.id}
                  tier={t}
                  active={activeTierId === t.id}
                  onSelect={() => setActiveTierId(t.id)}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRegions.map((region, i) => {
              const dateOverride = seasonal.regionDateRange?.[region.code];
              const effFrom = dateOverride?.[0] ?? seasonal.dateRange[0];
              const effTo = dateOverride?.[1] ?? seasonal.dateRange[1];
              const dateOverridden = !!dateOverride;
              const anyOv =
                dateOverridden ||
                seasonal.tiers.some(
                  (t) =>
                    t.regionGsr?.[region.code] !== undefined ||
                    t.regionGift?.[region.code] !== undefined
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
                  {!isSingle && (
                    <>
                      <td className={cn("excel-cell p-0 relative", dateOverridden && "!bg-primary/[0.04]")}>
                        <input
                          type="date"
                          value={effFrom}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (v === seasonal.dateRange[0] && effTo === seasonal.dateRange[1]) {
                              overrideSeasonalDate(region.code, null);
                            } else {
                              overrideSeasonalDate(region.code, [v, effTo]);
                            }
                          }}
                          className={cn(
                            "w-full h-full px-2 text-[11px] tabular-nums bg-transparent focus:outline-none focus:ring-2 focus:ring-primary focus:ring-inset",
                            dateOverridden ? "font-black text-primary" : "text-muted-foreground"
                          )}
                        />
                      </td>
                      <td className={cn("excel-cell p-0 relative", dateOverridden && "!bg-primary/[0.04]")}>
                        <input
                          type="date"
                          value={effTo}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (effFrom === seasonal.dateRange[0] && v === seasonal.dateRange[1]) {
                              overrideSeasonalDate(region.code, null);
                            } else {
                              overrideSeasonalDate(region.code, [effFrom, v]);
                            }
                          }}
                          className={cn(
                            "w-full h-full px-2 text-[11px] tabular-nums bg-transparent focus:outline-none focus:ring-2 focus:ring-primary focus:ring-inset",
                            dateOverridden ? "font-black text-primary" : "text-muted-foreground"
                          )}
                        />
                        {dateOverridden && (
                          <button
                            onClick={() => overrideSeasonalDate(region.code, null)}
                            className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-0.5 text-muted-foreground hover:text-foreground"
                            title="Reset dates to master"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        )}
                      </td>
                    </>
                  )}
                  {visibleTiers.map((tier) => {
                    const gsrOv = tier.regionGsr?.[region.code];
                    const giftOv = tier.regionGift?.[region.code];
                    const gsrOverridden = gsrOv !== undefined;
                    const giftOverridden = giftOv !== undefined;
                    const effGsr = gsrOverridden ? Number(gsrOv) : tier.minGsr;
                    const effGift = giftOverridden ? String(giftOv) : tier.gift;
                    const activeCls = activeTierId === tier.id ? "!bg-primary/[0.03]" : "";
                    return (
                      <TierCells
                        key={tier.id}
                        effGsr={effGsr}
                        effGift={effGift}
                        gsrOverridden={gsrOverridden}
                        giftOverridden={giftOverridden}
                        activeCls={activeCls}
                        onGsr={(v) => {
                          const n = v ?? 0;
                          if (n === tier.minGsr) overrideSeasonalTierGsr(tier.id, region.code, null);
                          else overrideSeasonalTierGsr(tier.id, region.code, n);
                        }}
                        onGift={(v) => {
                          if (v === tier.gift) overrideSeasonalTierGift(tier.id, region.code, null);
                          else overrideSeasonalTierGift(tier.id, region.code, v);
                        }}
                        onResetGsr={() => overrideSeasonalTierGsr(tier.id, region.code, null)}
                        onResetGift={() => overrideSeasonalTierGift(tier.id, region.code, null)}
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
          <span>Tiers: {seasonal.tiers.length}</span>
          <span>Regions: {filteredRegions.length}</span>
        </div>
        <div className="flex items-center gap-4 text-white text-[10px]">
          <span className="opacity-80">
            {seasonal.dateRange[0]} → {seasonal.dateRange[1]}
          </span>
        </div>
      </footer>
    </div>
  );
}

function TierHeaderGroup({
  tier,
  active,
  onSelect,
}: {
  tier: { id: string; minGsr: number; gift: string };
  active: boolean;
  onSelect: () => void;
}) {
  const base = cn(
    "excel-header-cell text-center text-[#333] font-bold cursor-pointer hover:bg-[#DDE7CB] w-32",
    active && "!bg-primary/10 text-primary"
  );
  return (
    <>
      <th className={base} onClick={onSelect} title={`Master ≥ ₹${tier.minGsr.toLocaleString()}`}>
        <div className="text-[9px] leading-tight">GSR ≥</div>
        <div className="text-[8px] font-medium text-muted-foreground tabular-nums">
          ₹{tier.minGsr.toLocaleString()}
        </div>
      </th>
      <th className={cn(base, "w-48")} onClick={onSelect} title={`Master gift: ${tier.gift}`}>
        <div className="text-[9px] leading-tight inline-flex items-center gap-1 justify-center">
          <Gift className="h-3 w-3" /> GIFT
        </div>
        <div className="text-[8px] font-medium text-muted-foreground truncate px-1">{tier.gift}</div>
      </th>
    </>
  );
}

function TierCells({
  effGsr,
  effGift,
  gsrOverridden,
  giftOverridden,
  activeCls,
  onGsr,
  onGift,
  onResetGsr,
  onResetGift,
}: {
  effGsr: number;
  effGift: string;
  gsrOverridden: boolean;
  giftOverridden: boolean;
  activeCls: string;
  onGsr: (v: number | null) => void;
  onGift: (v: string) => void;
  onResetGsr: () => void;
  onResetGift: () => void;
}) {
  return (
    <>
      <td
        className={cn(
          "excel-cell p-0 focus-within:z-40 focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset relative group/gsr",
          activeCls,
          gsrOverridden && "!bg-primary/[0.05]"
        )}
      >
        <EditableNumber
          value={effGsr}
          onCommit={onGsr}
          prefix="₹"
          className={cn(
            "[&_input]:font-bold",
            gsrOverridden
              ? "[&_input]:text-primary [&_input]:font-black"
              : "[&_input]:text-muted-foreground"
          )}
        />
        {gsrOverridden && (
          <button
            onClick={onResetGsr}
            className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover/gsr:opacity-100 p-0.5 text-muted-foreground hover:text-foreground"
            title="Reset GSR to master"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </td>
      <td
        className={cn(
          "excel-cell p-0 focus-within:z-40 focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset relative group/gift",
          activeCls,
          giftOverridden && "!bg-primary/[0.05]"
        )}
      >
        <GiftInput
          value={effGift}
          onCommit={onGift}
          overridden={giftOverridden}
        />
        {giftOverridden && (
          <button
            onClick={onResetGift}
            className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover/gift:opacity-100 p-0.5 text-muted-foreground hover:text-foreground"
            title="Reset gift to master"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </td>
    </>
  );
}

function GiftInput({
  value,
  onCommit,
  overridden,
}: {
  value: string;
  onCommit: (v: string) => void;
  overridden: boolean;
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
