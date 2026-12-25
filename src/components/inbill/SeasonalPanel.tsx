import { useExtraSchemes } from "@/lib/extra-schemes-store";
import { useSeasonalScoped } from "@/lib/scheme-version-overlay";
import { VersionBar } from "@/components/scheme/VersionBar";
import { useScheme as useInbill } from "@/lib/inbill-store";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { REGIONS } from "@/lib/inbill-data";
import { EditableNumber } from "@/components/scheme/EditableNumber";
import { EditableText, PanelHeader, SchemeSectionCard } from "./scheme-primitives";
import { Plus, Trash2, Gift, Settings2, Save, RotateCcw } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function SeasonalPanel() {
  const selectedRegionCodes = useInbill((s) => s.selectedRegionCodes);
  const scopedSeasonal = useSeasonalScoped(selectedRegionCodes);
  const { seasonal, scoped, setSeasonal, updateGiftTier, addGiftTier, deleteGiftTier } = scopedSeasonal;
  const baseline = useExtraSchemes((s) => s.baselineSeasonal);
  const { overrideSeasonalDate, overrideSeasonalTierGsr, overrideSeasonalTierGift } = useExtraSchemes();
  // In a non-master version, the version IS the region scope —
  // per-region overrides are disabled (the snapshot's values apply to every region in scope).
  const region =
    !scoped && selectedRegionCodes.length === 1
      ? REGIONS.find((r) => r.code === selectedRegionCodes[0]) ?? null
      : null;
  const inRegion = !!region;
  const regionCode = region?.code ?? null;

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

  const dateOverride = inRegion ? seasonal.regionDateRange?.[regionCode!] : undefined;
  const effDateRange: [string, string] = [
    dateOverride?.[0] ?? seasonal.dateRange[0],
    dateOverride?.[1] ?? seasonal.dateRange[1],
  ];
  const dateOverridden = !!dateOverride;
  const masterTitleChanged = !scoped && baseline.title !== seasonal.title;
  const masterIntroChanged = !scoped && baseline.intro !== seasonal.intro;
  const masterDatesChanged =
    !scoped && !inRegion &&
    (baseline.dateRange[0] !== seasonal.dateRange[0] ||
      baseline.dateRange[1] !== seasonal.dateRange[1]);

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      <VersionBar tableId="seasonal" defaultTitle="Seasonal — Master" />
      <PanelHeader
        super="Scheme"
        title="Seasonal"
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
          title={seasonal.title}
          onTitleChange={(title) => setSeasonal({ title })}
          dateRange={effDateRange}
          onDateRangeChange={(range) => {
            if (inRegion) {
              if (range[0] === seasonal.dateRange[0] && range[1] === seasonal.dateRange[1]) {
                overrideSeasonalDate(regionCode!, null);
              } else {
                overrideSeasonalDate(regionCode!, range);
              }
            } else {
              setSeasonal({ dateRange: range });
            }
          }}
          intro={seasonal.intro}
          onIntroChange={(intro) => setSeasonal({ intro })}
          toolbar={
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
          }
        >
          {(dateOverridden || masterDatesChanged || masterTitleChanged || masterIntroChanged) && (
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-tight flex-wrap">
              {dateOverridden && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/5 text-primary border border-primary/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {regionCode} date override
                  <button
                    onClick={() => overrideSeasonalDate(regionCode!, null)}
                    className="ml-1 text-muted-foreground hover:text-foreground inline-flex items-center"
                    title={`Revert to master ${seasonal.dateRange[0]} → ${seasonal.dateRange[1]}`}
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                </span>
              )}
              {masterDatesChanged && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/5 text-primary border border-primary/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Master dates changed
                </span>
              )}
              {masterTitleChanged && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/5 text-primary border border-primary/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Title changed
                </span>
              )}
              {masterIntroChanged && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/5 text-primary border border-primary/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Intro changed
                </span>
              )}
            </div>
          )}

          <div className="rounded-lg border border-border overflow-hidden">
            <table className="w-full text-[12px]">
              <thead className="bg-muted/40">
                <tr>
                  <th className="text-left px-3 py-2 font-black uppercase tracking-tight text-[10px] text-muted-foreground">
                    GSR ≥ (₹)
                  </th>
                  <th className="text-left px-3 py-2 font-black uppercase tracking-tight text-[10px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Gift className="h-3 w-3" /> Gift benefit (One Time)
                    </span>
                  </th>
                  <th className="w-40" />
                </tr>
              </thead>
              <tbody>
                 {seasonal.tiers.map((tier) => {
                  const baseTier = baseline.tiers.find((t) => t.id === tier.id) ?? null;
                  const masterGsrChanged = !scoped && !inRegion && (!baseTier || baseTier.minGsr !== tier.minGsr);
                  const masterGiftChanged = !scoped && !inRegion && (!baseTier || baseTier.gift !== tier.gift);
                  const gsrOverride = inRegion ? tier.regionGsr?.[regionCode!] : undefined;
                  const giftOverride = inRegion ? tier.regionGift?.[regionCode!] : undefined;
                  const gsrOverridden = gsrOverride !== undefined;
                  const giftOverridden = giftOverride !== undefined;
                  const effGsr = gsrOverridden ? Number(gsrOverride) : tier.minGsr;
                  const effGift = giftOverridden ? String(giftOverride) : tier.gift;
                  const commitGsr = (v: number | null) => {
                    const next = v ?? 0;
                    if (inRegion) {
                      if (next === tier.minGsr) overrideSeasonalTierGsr(tier.id, regionCode!, null);
                      else overrideSeasonalTierGsr(tier.id, regionCode!, next);
                    } else {
                      updateGiftTier(tier.id, { minGsr: next });
                    }
                  };
                  const commitGift = (v: string) => {
                    if (inRegion) {
                      if (v === tier.gift) overrideSeasonalTierGift(tier.id, regionCode!, null);
                      else overrideSeasonalTierGift(tier.id, regionCode!, v);
                    } else {
                      updateGiftTier(tier.id, { gift: v });
                    }
                  };
                  return (
                    <tr key={tier.id} className="border-t border-border">
                      <td className="px-2 py-1 w-40">
                        <div
                          className={cn(
                            "h-8 border border-transparent hover:border-border rounded",
                            (gsrOverridden || masterGsrChanged) && "bg-primary/5 border-primary/20"
                          )}
                        >
                          <EditableNumber
                            value={effGsr}
                            onCommit={commitGsr}
                            prefix="₹"
                            align="right"
                            className={cn(
                              (gsrOverridden || masterGsrChanged) && "[&_input]:text-primary [&_input]:font-black"
                            )}
                          />
                        </div>
                      </td>
                      <td className="px-2 py-1">
                        <div
                          className={cn(
                            "rounded",
                            (giftOverridden || masterGiftChanged) && "bg-primary/5 border border-primary/20"
                          )}
                        >
                          <EditableText
                            value={effGift}
                            onCommit={commitGift}
                            placeholder="e.g. Silver coin 10g"
                            className={cn(
                              "text-[12px] font-semibold w-full",
                              (giftOverridden || masterGiftChanged) && "!text-primary font-black"
                            )}
                          />
                        </div>
                      </td>
                      <td className="px-2">
                        <div className="flex items-center gap-1 justify-end">
                          <Link
                            to="/inbill/seasonal"
                            search={{ focus: tier.id }}
                            className="inline-flex items-center gap-1 h-6 px-2 rounded border border-border bg-background hover:bg-primary hover:text-primary-foreground hover:border-primary text-[10px] font-bold uppercase tracking-tight transition-colors"
                            title="Edit per-region values for this tier"
                          >
                            <Settings2 className="h-3 w-3" />
                            Edit
                          </Link>
                          {inRegion && (gsrOverridden || giftOverridden) && (
                            <button
                              onClick={() => {
                                if (gsrOverridden) overrideSeasonalTierGsr(tier.id, regionCode!, null);
                                if (giftOverridden) overrideSeasonalTierGift(tier.id, regionCode!, null);
                              }}
                              className="opacity-50 hover:opacity-100 hover:text-primary"
                              title="Revert overrides to master"
                            >
                              <RotateCcw className="h-3 w-3" />
                            </button>
                          )}
                          {!inRegion && (
                            <button
                              onClick={() => deleteGiftTier(tier.id)}
                              className="opacity-30 hover:opacity-100 hover:text-destructive"
                              title="Delete tier"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!inRegion ? (
            <button
              onClick={addGiftTier}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-dashed border-border text-[11px] font-bold text-muted-foreground hover:text-primary hover:border-primary transition-colors"
            >
              <Plus className="h-3 w-3" /> Add gift tier
            </button>
          ) : (
            <p className="text-[11px] italic text-muted-foreground">
              Tiers can only be added/removed from All India master. Switch the
              region scope above to add or delete a tier.
            </p>
          )}
        </SchemeSectionCard>
      </div>
    </div>
  );
}