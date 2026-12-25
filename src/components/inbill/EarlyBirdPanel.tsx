import { useExtraSchemes, type EarlyBirdBlock } from "@/lib/extra-schemes-store";
import { useEarlyBirdScoped } from "@/lib/scheme-version-overlay";
import { VersionBar } from "@/components/scheme/VersionBar";
import { useScheme as useInbill } from "@/lib/inbill-store";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { REGIONS } from "@/lib/inbill-data";
import { EditableNumber } from "@/components/scheme/EditableNumber";
import { PanelHeader, ProductChips, SchemeSectionCard } from "./scheme-primitives";
import { Plus, Trash2, RotateCcw, Settings2, Save } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

export function EarlyBirdPanel() {
  const selectedRegionCodes = useInbill((s) => s.selectedRegionCodes);
  const eb = useEarlyBirdScoped(selectedRegionCodes);
  const {
    earlyBird,
    scoped,
    setEarly,
    addEarlyBlock,
    deleteEarlyBlock,
    updateEarlyBlock,
    addEarlySlab,
    updateEarlySlab,
    deleteEarlySlab,
  } = eb;
  const baselineEarly = useExtraSchemes((s) => s.baselineEarly);
  const { overrideEarlySlabRegion, overrideEarlyBlockDate, overrideEarlySlabRange } = useExtraSchemes();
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
  // Inside a non-master version, the version is the region scope — no per-region overrides.
  const region =
    !scoped && selectedRegionCodes.length === 1
      ? REGIONS.find((r) => r.code === selectedRegionCodes[0]) ?? null
      : null;

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      <VersionBar tableId="early_bird" defaultTitle="Early Bird — Master" />
      <PanelHeader
        super="Scheme"
        title="Early Bird"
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
          title={earlyBird.title}
          onTitleChange={(title) => setEarly({ title })}
          intro={earlyBird.intro}
          onIntroChange={(intro) => setEarly({ intro })}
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
              <button
                onClick={addEarlyBlock}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-[11px] font-bold hover:bg-primary/90"
              >
                <Plus className="h-3 w-3" /> Add date range
              </button>
            </div>
          }
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
            {earlyBird.blocks.map((b) => (
              <EarlyBlockCard
                key={b.id}
                block={b}
                baselineBlock={baselineEarly.blocks.find((x) => x.id === b.id) ?? null}
                regionCode={region?.code ?? null}
                canDelete={earlyBird.blocks.length > 1}
                onChange={(patch) => updateEarlyBlock(b.id, patch)}
                onDelete={() => deleteEarlyBlock(b.id)}
                onAddSlab={() => addEarlySlab(b.id)}
                onUpdateSlab={(sid, p) => updateEarlySlab(b.id, sid, p)}
                onDeleteSlab={(sid) => deleteEarlySlab(b.id, sid)}
                onOverride={(sid, v) =>
                  region && overrideEarlySlabRegion(b.id, sid, region.code, v)
                }
                onOverrideDate={(range) =>
                  region && overrideEarlyBlockDate(b.id, region.code, range)
                }
                onOverrideRange={(sid, range) =>
                  region && overrideEarlySlabRange(b.id, sid, region.code, range)
                }
              />
            ))}
          </div>
        </SchemeSectionCard>
      </div>
    </div>
  );
}

function EarlyBlockCard({
  block,
  baselineBlock,
  regionCode,
  canDelete,
  onChange,
  onDelete,
  onAddSlab,
  onUpdateSlab,
  onDeleteSlab,
  onOverride,
  onOverrideDate,
  onOverrideRange,
}: {
  block: EarlyBirdBlock;
  baselineBlock: EarlyBirdBlock | null;
  regionCode: string | null;
  canDelete: boolean;
  onChange: (patch: Partial<EarlyBirdBlock>) => void;
  onDelete: () => void;
  onAddSlab: () => void;
  onUpdateSlab: (slabId: string, patch: Partial<EarlyBirdBlock["slabs"][number]>) => void;
  onDeleteSlab: (slabId: string) => void;
  onOverride: (slabId: string, value: number | null) => void;
  onOverrideDate: (range: [string, string] | null) => void;
  onOverrideRange: (
    slabId: string,
    range: { min: number; max: number | null } | null
  ) => void;
}) {
  const inRegion = !!regionCode;
  const dateOverride = inRegion ? block.regionDateRange?.[regionCode!] : undefined;
  const effFrom = dateOverride?.[0] ?? block.dateRange[0];
  const effTo = dateOverride?.[1] ?? block.dateRange[1];
  const dateOverridden = !!dateOverride;
  const masterFromChanged =
    !inRegion && (!baselineBlock || baselineBlock.dateRange[0] !== block.dateRange[0]);
  const masterToChanged =
    !inRegion && (!baselineBlock || baselineBlock.dateRange[1] !== block.dateRange[1]);
  const commitDate = (from: string, to: string) => {
    if (from === block.dateRange[0] && to === block.dateRange[1]) onOverrideDate(null);
    else onOverrideDate([from, to]);
  };
  return (
    <div className="rounded-lg border border-border bg-white overflow-hidden">
      <div className="px-3 py-2 border-b border-border bg-[#FAFBFC] flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold min-w-0 flex-wrap">
          <input
            type="date"
            value={inRegion ? effFrom : block.dateRange[0]}
            onChange={(e) =>
              inRegion
                ? commitDate(e.target.value, effTo)
                : onChange({ dateRange: [e.target.value, block.dateRange[1]] })
            }
            className={cn(
              "bg-transparent border border-border rounded px-1.5 py-0.5",
              inRegion && dateOverridden && "text-primary font-black border-primary/40 bg-primary/5",
              masterFromChanged && "text-primary font-black border-primary/40 bg-primary/5"
            )}
          />
          <span className="text-muted-foreground">→</span>
          <input
            type="date"
            value={inRegion ? effTo : block.dateRange[1]}
            onChange={(e) =>
              inRegion
                ? commitDate(effFrom, e.target.value)
                : onChange({ dateRange: [block.dateRange[0], e.target.value] })
            }
            className={cn(
              "bg-transparent border border-border rounded px-1.5 py-0.5",
              inRegion && dateOverridden && "text-primary font-black border-primary/40 bg-primary/5",
              masterToChanged && "text-primary font-black border-primary/40 bg-primary/5"
            )}
          />
          {inRegion && dateOverridden && (
            <button
              onClick={() => onOverrideDate(null)}
              className="opacity-60 hover:opacity-100 hover:text-primary"
              title={`Revert dates to master (${block.dateRange[0]} → ${block.dateRange[1]})`}
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
          </div>
          {canDelete && !inRegion && (
            <button
              onClick={onDelete}
              className="opacity-40 hover:opacity-100 hover:text-destructive shrink-0"
              title="Delete date range"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {/* Per-slab edit buttons live in each row */}
      </div>

      <table className="w-full text-[12px]">
        <thead className="bg-muted/30">
          <tr>
            <th className="text-left px-2 py-1.5 font-black uppercase tracking-tight text-[10px] text-muted-foreground">
              GSR (₹)
            </th>
            <th className="text-right px-2 py-1.5 font-black uppercase tracking-tight text-[10px] text-muted-foreground w-20">
              {inRegion ? `${regionCode} CN %` : "CN %"}
            </th>
            <th className="w-7" />
          </tr>
        </thead>
        <tbody>
          {block.slabs.map((sl, idx) => {
            const isLast = idx === block.slabs.length - 1;
            const baseSlab = baselineBlock?.slabs.find((x) => x.id === sl.id) ?? null;
            const masterRangeChanged =
              !inRegion && (!baseSlab || Number(baseSlab.min) !== Number(sl.min) || baseSlab.max !== sl.max);
            const masterValueChanged =
              !inRegion && (!baseSlab || baseSlab.value !== sl.value);
            const override = inRegion ? sl.regionData?.[regionCode!] : undefined;
            const isOverridden = override !== undefined;
            const effective = isOverridden ? Number(override) : Number(sl.value);
            const rangeOverride = inRegion ? sl.regionRange?.[regionCode!] : undefined;
            const rangeOverridden = !!rangeOverride;
            const effMin = rangeOverride?.min ?? Number(sl.min);
            const effMax = rangeOverride?.max ?? sl.max;
            const openEnded = effMax === null;
            const commitRange = (min: number, max: number | null) => {
              if (inRegion) {
                if (min === Number(sl.min) && max === sl.max) onOverrideRange(sl.id, null);
                else onOverrideRange(sl.id, { min, max });
              } else {
                onUpdateSlab(sl.id, { min, max });
              }
            };
            return (
              <tr key={sl.id} className="border-t border-border">
                <td className="px-2 py-1">
                  <div className="flex items-center gap-1">
                    <div
                      className={cn(
                        "flex-1 h-7 border border-transparent hover:border-border rounded",
                        inRegion && rangeOverridden && "bg-primary/5 border-primary/20",
                        masterRangeChanged && "bg-primary/5 border-primary/20"
                      )}
                    >
                      <EditableNumber
                        value={effMin}
                        onCommit={(v) => commitRange(v ?? 0, effMax)}
                        align="right"
                        className={cn(
                          inRegion && rangeOverridden && "[&_input]:text-primary [&_input]:font-black",
                          masterRangeChanged && "[&_input]:text-primary [&_input]:font-black"
                        )}
                      />
                    </div>
                    <span className="text-muted-foreground text-[10px]">–</span>
                    {openEnded ? (
                      <button
                        onClick={() =>
                          (inRegion || isLast) && commitRange(effMin, effMin + 99999)
                        }
                        className="flex-1 h-7 text-[11px] font-bold text-primary text-center"
                        title="Set upper bound"
                      >
                        &gt;= {effMin.toLocaleString()}
                      </button>
                    ) : (
                      <div
                        className={cn(
                          "flex-1 h-7 border border-transparent hover:border-border rounded",
                          inRegion && rangeOverridden && "bg-primary/5 border-primary/20",
                          masterRangeChanged && "bg-primary/5 border-primary/20"
                        )}
                      >
                        <EditableNumber
                          value={Number(effMax)}
                          onCommit={(v) => commitRange(effMin, v ?? 0)}
                          align="right"
                          className={cn(
                            inRegion && rangeOverridden && "[&_input]:text-primary [&_input]:font-black",
                            masterRangeChanged && "[&_input]:text-primary [&_input]:font-black"
                          )}
                        />
                      </div>
                    )}
                    {(isLast || (inRegion && rangeOverridden)) && (
                      <button
                        onClick={() =>
                          commitRange(effMin, openEnded ? effMin + 99999 : null)
                        }
                        className="text-[9px] font-bold text-muted-foreground hover:text-primary px-1"
                        title="Toggle open-ended"
                      >
                        {openEnded ? "≤" : "≥"}
                      </button>
                    )}
                    {inRegion && rangeOverridden && (
                      <button
                        onClick={() => onOverrideRange(sl.id, null)}
                        className="opacity-50 hover:opacity-100 hover:text-primary"
                        title={`Revert range to master (${sl.min}–${sl.max ?? "∞"})`}
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </td>
                <td className="px-2 py-1">
                  <div
                    className={cn(
                      "h-7 border border-transparent hover:border-border rounded relative",
                      isOverridden && "bg-primary/5 border-primary/20",
                      masterValueChanged && "bg-primary/5 border-primary/20 [&_input]:text-primary [&_input]:font-black"
                    )}
                    title={
                      inRegion && !isOverridden
                        ? `Master: ${sl.value}% — click to override for ${regionCode}`
                        : undefined
                    }
                  >
                    <EditableNumber
                      value={effective}
                      onCommit={(v) =>
                        inRegion
                          ? onOverride(sl.id, v ?? 0)
                          : onUpdateSlab(sl.id, { value: v ?? 0 })
                      }
                      suffix="%"
                      align="right"
                    />
                    {inRegion && !isOverridden && (
                      <span className="absolute right-1 top-0 text-[8px] font-bold text-muted-foreground/60 uppercase tracking-tighter pointer-events-none">
                        master
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-1">
                  <div className="flex items-center gap-1 justify-end">
                  <Link
                    to="/inbill/early/$blockId"
                    params={{ blockId: block.id }}
                    search={{ focus: sl.id }}
                    className="inline-flex items-center gap-1 h-6 px-2 rounded border border-border bg-background hover:bg-primary hover:text-primary-foreground hover:border-primary text-[10px] font-bold uppercase tracking-tight transition-colors"
                    title="Edit per-region values for this slab"
                  >
                    <Settings2 className="h-3 w-3" />
                    Edit
                  </Link>
                  {inRegion ? (
                    isOverridden && (
                      <button
                        onClick={() => onOverride(sl.id, null)}
                        className="opacity-50 hover:opacity-100 hover:text-primary"
                        title="Revert to master"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )
                  ) : (
                    <button
                      onClick={() => onDeleteSlab(sl.id)}
                      className="opacity-30 hover:opacity-100 hover:text-destructive"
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
        <div className="px-2 py-2 border-t border-border flex items-center justify-between gap-2">
          <button
            onClick={onAddSlab}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-dashed border-border text-[10px] font-bold text-muted-foreground hover:text-primary hover:border-primary"
          >
            <Plus className="h-3 w-3" /> Add slab
          </button>
        </div>
      )}

      {!inRegion && (
        <div className="px-3 py-2 border-t border-border space-y-1">
          <div className="text-[9px] font-black uppercase tracking-wider text-muted-foreground/70">
            Applies to
          </div>
          <ProductChips
            selected={block.products}
            onChange={(products) => onChange({ products })}
          />
        </div>
      )}
    </div>
  );
}