import { useExtraSchemes, type Slab } from "@/lib/extra-schemes-store";
import { usePremLuxScoped } from "@/lib/scheme-version-overlay";
import { VersionBar } from "@/components/scheme/VersionBar";
import { useScheme as useInbill } from "@/lib/inbill-store";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { REGIONS } from "@/lib/inbill-data";
import { EditableNumber } from "@/components/scheme/EditableNumber";
import { PanelHeader, ProductChips, SchemeSectionCard } from "./scheme-primitives";
import { Plus, Trash2, Save, Settings2, RotateCcw } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function PremiumLuxuryPanel({ kind }: { kind: "premium" | "luxury" }) {
  const selectedRegionCodes = useInbill((s) => s.selectedRegionCodes);
  const sp = usePremLuxScoped(kind, selectedRegionCodes);
  const { data, scoped } = sp;
  const setPremLux = (_k: "premium" | "luxury", patch: Partial<typeof data>) => sp.setPremLux(patch);
  const updatePremLuxSlab = (_k: "premium" | "luxury", id: string, patch: Partial<Slab>) =>
    sp.updateSlab(id, patch);
  const addPremLuxSlab = (_k: "premium" | "luxury", columnIndex?: number) => sp.addSlab(columnIndex);
  const deletePremLuxSlab = (_k: "premium" | "luxury", id: string) => sp.deleteSlab(id);
  const baseline = useExtraSchemes((s) => (kind === "premium" ? s.baselinePremium : s.baselineLuxury));
  const { overridePremLuxSlabRegion, overridePremLuxDate, overridePremLuxSlabRange } = useExtraSchemes();

  // Non-master version: the version's snapshot IS the region scope — no per-region overrides inside.
  const region =
    !scoped && selectedRegionCodes.length === 1
      ? REGIONS.find((r) => r.code === selectedRegionCodes[0]) ?? null
      : null;
  const inRegion = !!region;
  const regionCode = region?.code ?? null;

  // ----- save changes (mirrors EarlyBirdPanel) -----
  const inbillChanges = useInbill((s) => s.changes.length);
  const clearInbillChanges = useInbill((s) => s.clearAllChanges);
  const slabChanges = useSlabs((s) => s.changes.length);
  const clearSlabChanges = useSlabs((s) => s.clearAllChanges);
  const extraChangesMap = useExtraSchemes((s) => s.changes);
  const clearExtraChanges = useExtraSchemes((s) => s.clearChanges);
  const extraChangeCount = Object.values(extraChangesMap).reduce((a, b) => a + b, 0);
  const totalChanges = inbillChanges + slabChanges + extraChangeCount;
  const handleSave = () => {
    if (totalChanges === 0) {
      toast.info("No changes to save");
      return;
    }
    toast.success(`Saved ${totalChanges} change${totalChanges === 1 ? "" : "s"} as draft`, {
      description: "Changes remain in the delta tracker until the scheme letter is dispatched to all regions.",
    });
  };

  // ----- effective date range (master vs. region-overridden) -----
  const dateOverride = inRegion ? data.regionDateRange?.[regionCode!] : undefined;
  const effDateRange: [string, string] = [
    dateOverride?.[0] ?? data.dateRange[0],
    dateOverride?.[1] ?? data.dateRange[1],
  ];
  const dateOverridden = !!dateOverride;
  const masterDatesChanged =
    !scoped && !inRegion &&
    (baseline.dateRange[0] !== data.dateRange[0] ||
      baseline.dateRange[1] !== data.dateRange[1]);

  // Group slabs by their explicit column tag. Any slab whose column index
  // exceeds the current splitInto falls into the last visible column so
  // nothing disappears when the user shrinks the layout.
  const splitInto = Math.max(1, data.splitInto);
  const columns: Slab[][] = Array.from({ length: splitInto }, () => []);
  for (const sl of data.slabs) {
    const c = sl.column ?? 0;
    const idx = Math.min(c, splitInto - 1);
    columns[idx].push(sl);
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      <VersionBar tableId={kind} defaultTitle={(kind === "premium" ? "Premium" : "Luxury") + " — Master"} />
      <PanelHeader
        super="Scheme"
        title={kind === "premium" ? "Premium Scheme" : "Luxury Scheme"}
        context={
          <>
            <div className="h-8 w-[1px] bg-border mx-2" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">
                Viewing Context
              </span>
              <span
                className={cn(
                  "text-[12px] font-bold flex items-center gap-1.5",
                  region ? "text-primary" : "text-success"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    region ? "bg-primary" : "bg-success"
                  )}
                />
                {region
                  ? `${region.name} Overrides`
                  : selectedRegionCodes.length > 1
                    ? `${selectedRegionCodes.length} Regions Selected`
                    : "All India Master"}
              </span>
            </div>
          </>
        }
      />
      <div className="flex-1 overflow-auto p-4 space-y-4 bg-muted/20">
        <SchemeSectionCard
          title={data.title}
          onTitleChange={(title) => setPremLux(kind, { title })}
          dateRange={effDateRange}
          onDateRangeChange={(range) => {
            if (inRegion) {
              if (range[0] === data.dateRange[0] && range[1] === data.dateRange[1]) {
                overridePremLuxDate(kind, regionCode!, null);
              } else {
                overridePremLuxDate(kind, regionCode!, range);
              }
            } else {
              setPremLux(kind, { dateRange: range });
            }
          }}
          intro={data.intro}
          onIntroChange={(intro) => setPremLux(kind, { intro })}
          toolbar={
            <div className="flex items-center gap-2">
              <button
                onClick={handleSave}
                disabled={totalChanges === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-success text-white text-[11px] font-bold hover:bg-success/90 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Save className="h-3 w-3" /> Save changes
                {totalChanges > 0 && (
                  <span className="ml-1 rounded-full bg-white/20 px-1.5 py-px text-[9px]">
                    {totalChanges}
                  </span>
                )}
              </button>
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Split
              </label>
              <select
                value={data.splitInto}
                onChange={(e) => setPremLux(kind, { splitInto: Number(e.target.value) })}
                className="bg-white border border-border rounded px-2 py-1 text-[11px] font-bold"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} col{n > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>
          }
        >
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Products
            </label>
            <ProductChips
              selected={data.products}
              onChange={(products) => setPremLux(kind, { products })}
            />
          </div>

          {(dateOverridden || masterDatesChanged) && (
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-tight">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/5 text-primary border border-primary/20">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {dateOverridden ? `${regionCode} date override` : "Master dates changed"}
              </span>
              {dateOverridden && (
                <button
                  onClick={() => overridePremLuxDate(kind, regionCode!, null)}
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                  title={`Revert to master ${data.dateRange[0]} → ${data.dateRange[1]}`}
                >
                  <RotateCcw className="h-3 w-3" /> Revert
                </button>
              )}
            </div>
          )}

          <div className={`grid gap-3`} style={{ gridTemplateColumns: `repeat(${splitInto}, minmax(0, 1fr))` }}>
            {columns.map((col, idx) => (
              <div key={idx} className="rounded-lg border border-border overflow-hidden">
                <table className="w-full text-[11px]">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="text-left px-2 py-1.5 font-black uppercase tracking-tight text-[9px] text-muted-foreground">Vol(L)</th>
                      <th className="text-right px-2 py-1.5 font-black uppercase tracking-tight text-[9px] text-muted-foreground">
                        {inRegion ? `${regionCode} CN %` : "CN %"}
                      </th>
                      <th className="w-7" />
                    </tr>
                  </thead>
                  <tbody>
                    {col.map((slab) => {
                      const baseSlab = baseline.slabs.find((x) => x.id === slab.id) ?? null;
                      const masterRangeChanged =
                        !scoped && !inRegion &&
                        (!baseSlab ||
                          Number(baseSlab.min) !== Number(slab.min) ||
                          baseSlab.max !== slab.max);
                      const masterValueChanged =
                        !scoped && !inRegion && (!baseSlab || baseSlab.value !== slab.value);
                      const valOverride = inRegion ? slab.regionData?.[regionCode!] : undefined;
                      const valOverridden = valOverride !== undefined;
                      const effValue =
                        valOverridden
                          ? Number(valOverride)
                          : typeof slab.value === "number"
                            ? slab.value
                            : 0;
                      const rangeOverride = inRegion ? slab.regionRange?.[regionCode!] : undefined;
                      const rangeOverridden = !!rangeOverride;
                      const effMin = rangeOverride?.min ?? Number(slab.min);
                      const effMax = rangeOverride?.max ?? slab.max;
                      const commitMin = (v: number | null) => {
                        const next = v ?? 0;
                        if (inRegion) {
                          if (next === Number(slab.min) && effMax === slab.max) {
                            overridePremLuxSlabRange(kind, slab.id, regionCode!, null);
                          } else {
                            overridePremLuxSlabRange(kind, slab.id, regionCode!, { min: next, max: effMax });
                          }
                        } else {
                          updatePremLuxSlab(kind, slab.id, { min: next });
                        }
                      };
                      const commitMax = (v: number | null) => {
                        if (inRegion) {
                          if (effMin === Number(slab.min) && v === slab.max) {
                            overridePremLuxSlabRange(kind, slab.id, regionCode!, null);
                          } else {
                            overridePremLuxSlabRange(kind, slab.id, regionCode!, { min: effMin, max: v });
                          }
                        } else {
                          updatePremLuxSlab(kind, slab.id, { max: v });
                        }
                      };
                      const commitValue = (v: number | null) => {
                        const next = v ?? 0;
                        if (inRegion) {
                          if (next === Number(slab.value)) {
                            overridePremLuxSlabRegion(kind, slab.id, regionCode!, null);
                          } else {
                            overridePremLuxSlabRegion(kind, slab.id, regionCode!, next);
                          }
                        } else {
                          updatePremLuxSlab(kind, slab.id, { value: next });
                        }
                      };
                      return (
                        <tr key={slab.id} className="border-t border-border">
                          <td className="px-1 py-0.5">
                            <div className="flex items-center gap-1">
                              <div
                                className={cn(
                                  "w-16 h-7 border border-transparent hover:border-border rounded",
                                  inRegion && rangeOverridden && "bg-primary/5 border-primary/20",
                                  masterRangeChanged && "bg-primary/5 border-primary/20"
                                )}
                              >
                                <EditableNumber
                                  value={effMin}
                                  onCommit={commitMin}
                                  align="right"
                                  className={cn(
                                    inRegion && rangeOverridden && "[&_input]:text-primary [&_input]:font-black",
                                    masterRangeChanged && "[&_input]:text-primary [&_input]:font-black"
                                  )}
                                />
                              </div>
                              <span className="text-muted-foreground">–</span>
                              <div
                                className={cn(
                                  "w-16 h-7 border border-transparent hover:border-border rounded",
                                  inRegion && rangeOverridden && "bg-primary/5 border-primary/20",
                                  masterRangeChanged && "bg-primary/5 border-primary/20"
                                )}
                              >
                                <EditableNumber
                                  value={effMax}
                                  allowNull
                                  onCommit={commitMax}
                                  align="right"
                                  className={cn(
                                    inRegion && rangeOverridden && "[&_input]:text-primary [&_input]:font-black",
                                    masterRangeChanged && "[&_input]:text-primary [&_input]:font-black"
                                  )}
                                />
                              </div>
                              {inRegion && rangeOverridden && (
                                <button
                                  onClick={() =>
                                    overridePremLuxSlabRange(kind, slab.id, regionCode!, null)
                                  }
                                  className="opacity-50 hover:opacity-100 hover:text-primary"
                                  title={`Revert range to master (${slab.min}–${slab.max ?? "∞"})`}
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-1 py-0.5">
                            <div
                              className={cn(
                                "w-16 ml-auto h-7 border border-transparent hover:border-border rounded relative",
                                inRegion && valOverridden && "bg-primary/5 border-primary/20",
                                masterValueChanged &&
                                  "bg-primary/5 border-primary/20 [&_input]:text-primary [&_input]:font-black"
                              )}
                              title={
                                inRegion && !valOverridden
                                  ? `Master: ${slab.value}% — edit to override for ${regionCode}`
                                  : undefined
                              }
                            >
                              <EditableNumber
                                value={effValue}
                                onCommit={commitValue}
                                suffix="%"
                                className={cn(
                                  inRegion && valOverridden && "[&_input]:text-primary [&_input]:font-black"
                                )}
                              />
                            </div>
                          </td>
                          <td className="px-1">
                            <div className="flex items-center gap-1 justify-end">
                              <Link
                                to="/inbill/premlux/$kind"
                                params={{ kind }}
                                search={{ focus: slab.id }}
                                className="inline-flex items-center gap-1 h-6 px-2 rounded border border-border bg-background hover:bg-primary hover:text-primary-foreground hover:border-primary text-[10px] font-bold uppercase tracking-tight transition-colors"
                                title="Edit per-region values for this slab"
                              >
                                <Settings2 className="h-3 w-3" />
                                Edit
                              </Link>
                              {inRegion && valOverridden && (
                                <button
                                  onClick={() =>
                                    overridePremLuxSlabRegion(kind, slab.id, regionCode!, null)
                                  }
                                  className="opacity-50 hover:opacity-100 hover:text-primary"
                                  title={`Revert to master (${slab.value}%)`}
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </button>
                              )}
                              {!inRegion && (
                                <button
                                  onClick={() => deletePremLuxSlab(kind, slab.id)}
                                  className="opacity-30 hover:opacity-100 hover:text-destructive"
                                  title="Delete slab"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!inRegion && (
                  <button
                    onClick={() => addPremLuxSlab(kind, idx)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border-t border-dashed border-border text-[10px] font-bold uppercase tracking-tight text-muted-foreground hover:text-primary hover:bg-primary/5 transition-colors"
                  >
                    <Plus className="h-3 w-3" /> Add slab to column {idx + 1}
                  </button>
                )}
              </div>
            ))}
          </div>

          {inRegion && (
            <p className="text-[10px] font-medium text-muted-foreground italic">
              Switch to All India to add new slabs. Per-region overrides only.
            </p>
          )}
        </SchemeSectionCard>
      </div>
    </div>
  );
}