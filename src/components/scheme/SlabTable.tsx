import { useScheme, effectiveValue, isOverridden } from "@/lib/scheme-store";
import { type SlabTableId, type ValueSlab } from "@/lib/scheme-data";
import { useAllRegions } from "@/lib/all-regions";
import { EditableNumber } from "./EditableNumber";
import { cn } from "@/lib/utils";
import { Plus, Trash2, Copy, EyeOff, Eye } from "lucide-react";
import { useMemo } from "react";
import { useVersions } from "@/lib/scheme-versions-store";

interface Props {
  tableId: SlabTableId;
  title: string;
  subtitle: string;
}

export function SlabTable({ tableId, title, subtitle }: Props) {
  const REGIONS = useAllRegions();
  const {
    slabs,
    extraSlabs,
    excludedSlabs,
    selectedRegionCodes,
    updateSlabValue,
    updateSlabRange,
    addSlab,
    deleteSlab,
    duplicateSlab,
    hideSlabForRegion,
    unhideSlabForRegion,
    addExtraSlab,
    updateExtraSlab,
    deleteExtraSlab,
    overrideRegionValue,
  } = useScheme();

  // Active version + pending/committed overlay
  const activeVersion = useVersions((s) => {
    const list = s.versionsByTable["value_slabs"] ?? [];
    const id = s.activeByTable["value_slabs"];
    return list.find((v) => v.id === id) ?? list[0] ?? null;
  });
  const stagePatchRow = useVersions((s) => s.stagePatchRow);
  const stageDeleteRow = useVersions((s) => s.stageDeleteRow);
  const stageAddRow = useVersions((s) => s.stageAddRow);

  const isMasterVersion = !activeVersion || activeVersion.regionCodes.length === 0;
  // Apply version overlay only when the version "owns" the viewing context.
  // - Master version owns the view.
  // - Non-master owns only when the selected region context is inside its scope.
  const overlayApplies = useMemo(() => {
    if (!activeVersion) return false;
    if (isMasterVersion) return true;
    if (selectedRegionCodes.length === 0) return false;
    return selectedRegionCodes.every((c) => activeVersion.regionCodes.includes(c));
  }, [activeVersion, isMasterVersion, selectedRegionCodes]);

  const region = useMemo(() => {
    if (selectedRegionCodes.length === 1) {
      return REGIONS.find((r) => r.code === selectedRegionCodes[0]) ?? null;
    }
    return null;
  }, [selectedRegionCodes]);

  // Compose effective slabs with overlay (committed + pending) when it applies.
  const tableSlabs = useMemo(() => {
    const base = slabs.filter((s) => s.tableId === tableId);
    if (!overlayApplies || !activeVersion) {
      return base.slice().sort((a, b) => a.order - b.order);
    }
    const committedDel = new Set(activeVersion.deletedRowIds ?? []);
    const pendingDel = new Set(activeVersion.pendingDeleted ?? []);
    const allDel = new Set<string>([...committedDel, ...pendingDel]);
    const patches = {
      ...(activeVersion.rowPatches ?? {}),
    } as Record<string, Record<string, unknown>>;
    for (const [rid, p] of Object.entries(activeVersion.pendingPatches ?? {})) {
      patches[rid] = { ...(patches[rid] ?? {}), ...p };
    }
    const filtered = base
      .filter((s) => !allDel.has(s.id))
      .map((s) => {
        const p = patches[s.id];
        if (!p) return s;
        return { ...s, ...p } as ValueSlab;
      });
    const added = [
      ...((activeVersion.addedRows ?? []) as unknown as ValueSlab[]),
      ...((activeVersion.pendingAdded ?? []) as unknown as ValueSlab[]),
    ]
      .filter((s) => s.tableId === tableId && !allDel.has(s.id))
      .map((s) => (patches[s.id] ? ({ ...s, ...patches[s.id] } as ValueSlab) : s));
    return [...filtered, ...added].sort((a, b) => a.order - b.order);
  }, [slabs, tableId, overlayApplies, activeVersion]);

  const pendingPatches = activeVersion?.pendingPatches ?? {};
  const pendingAddedIds = new Set(
    ((activeVersion?.pendingAdded ?? []) as Array<{ id?: string }>).map((r) => r.id ?? ""),
  );
  const isRowDirty = (id: string) => Boolean(pendingPatches[id]) || pendingAddedIds.has(id);

  // Edit routing: when overlay applies, stage edits onto the active version.
  // Otherwise (e.g. viewing a region not in active version) fall back to base store.
  const onUpdateValue = (slabId: string, v: number) => {
    if (overlayApplies && activeVersion) {
      stagePatchRow("value_slabs", slabId, { value: v });
    } else {
      updateSlabValue(slabId, v);
    }
  };
  const onUpdateRange = (slabId: string, from: number, to: number | null) => {
    if (overlayApplies && activeVersion) {
      stagePatchRow("value_slabs", slabId, { gsrFrom: from, gsrTo: to });
    } else {
      updateSlabRange(slabId, from, to);
    }
  };
  const onAdd = () => {
    if (overlayApplies && activeVersion && !isMasterVersion) {
      const inTable = tableSlabs;
      const lastOrder = Math.max(0, ...inTable.map((x) => x.order));
      const id = `s_pending_${Date.now()}`;
      const unit = tableId === "gsr_to_cn_rupees" ? "RUPEES" : "PERCENT";
      const slab: ValueSlab = {
        id,
        tableId,
        order: lastOrder + 1,
        gsrFrom: 0,
        gsrTo: 0,
        value: 0,
        unit,
        regionData: {},
      };
      stageAddRow("value_slabs", slab as unknown as Record<string, unknown>);
    } else if (region) {
      addExtraSlab(tableId, region.code);
    } else {
      addSlab(tableId);
    }
  };
  const onDelete = (slabId: string) => {
    if (overlayApplies && activeVersion && !isMasterVersion) {
      stageDeleteRow("value_slabs", slabId);
    } else {
      deleteSlab(slabId);
    }
  };

  const regionExtras = region
    ? extraSlabs.filter((x) => x.tableId === tableId && x.regionCode === region.code)
    : [];

  const excluded = region ? excludedSlabs[region.code] ?? [] : [];

  const isPercent = tableId === "gsr_to_cn_percent";
  const unitSuffix = isPercent ? "%" : undefined;
  const unitPrefix = isPercent ? undefined : "₹";

  const renderEffective = (slab: ValueSlab) => {
    if (!region) return null;
    const overridden = isOverridden(slab, region.code);
    const eff = effectiveValue(slab, region.code);
    return (
      <div className="w-full flex items-center justify-between group/cell px-2 py-0.5 gap-2">
        <EditableNumber
          value={eff}
          onCommit={(v) => overrideRegionValue(slab.id, region.code, v ?? 0)}
          prefix={unitPrefix}
          suffix={unitSuffix}
        />
        {overridden ? (
          <button
            onClick={() => overrideRegionValue(slab.id, region.code, null)}
            className="text-[8px] font-bold text-muted-foreground uppercase opacity-0 group-hover/cell:opacity-100 hover:text-destructive"
            title="Revert to master"
          >
            Revert
          </button>
        ) : (
          <span className="text-[8px] font-bold text-muted-foreground/60 uppercase tracking-widest shrink-0">
            master
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white border border-border rounded-xl overflow-hidden shadow-sm">
      <div className="px-4 py-3 border-b border-border bg-[#F8F9FA] flex items-center justify-between">
        <div>
          <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{subtitle}</div>
          <h2 className="text-[14px] font-black text-foreground">{title}</h2>
        </div>
        <button
          onClick={() =>
            onAdd()
          }
          className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground px-3 py-1 text-[11px] font-bold hover:bg-primary/90 shadow-sm"
        >
          <Plus className="h-3.5 w-3.5" />
          {region ? `Add Slab for ${region.code}` : "Add Slab"}
        </button>
      </div>

      <div className="overflow-auto">
        <table className="excel-grid w-full">
          <thead>
            <tr className="sticky top-0 z-10 h-6">
              <th className="excel-row-header !bg-[#E6E6E6]"></th>
              <th className="excel-header-cell !bg-[#E6E6E6] min-w-[180px]">A</th>
              <th className="excel-header-cell !bg-[#E6E6E6] min-w-[180px]">B</th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-32">C</th>
              <th className="excel-header-cell !bg-[#E6E6E6] min-w-[200px]">D</th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-24"></th>
            </tr>
            <tr className="sticky top-[24px] z-10 h-7">
              <th className="excel-row-header !bg-[#E6E6E6]">#</th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">GSR From (₹)</th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">GSR To (₹)</th>
              <th className="excel-header-cell text-center text-[#333] font-bold">{isPercent ? "CN %" : "CN ₹"}</th>
              <th className="excel-header-cell text-[#333] font-bold uppercase tracking-tighter">
                {region ? `${region.code} CN` : "Billing Overrides"}
              </th>
              <th className="excel-header-cell"></th>
            </tr>
          </thead>
          <tbody>
            {tableSlabs.map((slab, i) => {
              const hiddenForRegion = region ? excluded.includes(slab.id) : false;
              const dirty = isRowDirty(slab.id);
              return (
                <tr
                  key={slab.id}
                  className={cn(
                    "group transition-colors",
                    hiddenForRegion ? "bg-destructive/5" : dirty ? "bg-amber-50 hover:bg-amber-100/60" : "hover:bg-muted/30"
                  )}
                >
                  <td className="excel-row-header tabular-nums">{i + 1}</td>
                  <td className={cn("excel-cell p-0", hiddenForRegion && "line-through text-muted-foreground")}>
                    <EditableNumber
                      value={slab.gsrFrom}
                      onCommit={(v) => onUpdateRange(slab.id, v ?? 0, slab.gsrTo)}
                      prefix="₹"
                      align="left"
                    />
                  </td>
                  <td className={cn("excel-cell p-0", hiddenForRegion && "line-through text-muted-foreground")}>
                    <EditableNumber
                      value={slab.gsrTo}
                      allowNull
                      onCommit={(v) => onUpdateRange(slab.id, slab.gsrFrom, v)}
                      prefix="₹"
                      align="left"
                    />
                  </td>
                  <td className={cn("excel-cell p-0", hiddenForRegion && "line-through text-muted-foreground")}>
                    <EditableNumber
                      value={slab.value}
                      onCommit={(v) => onUpdateValue(slab.id, v ?? 0)}
                      prefix={unitPrefix}
                      suffix={unitSuffix}
                    />
                  </td>
                  <td className="excel-cell p-0">
                    {region ? (
                      renderEffective(slab)
                    ) : (
                      <div className="w-full flex items-center justify-center gap-1.5 py-1 text-[10px] font-bold text-muted-foreground italic">
                        {Object.keys(slab.regionData).length > 0 ? (
                          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[9px] not-italic">
                            {Object.keys(slab.regionData).length} regional overrides — pick a region above to edit
                          </span>
                        ) : (
                          <span>Pick a region in the version scope to override</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="excel-cell text-center">
                    <div className="flex items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                      {region ? (
                        hiddenForRegion ? (
                          <button
                            onClick={() => unhideSlabForRegion(slab.id, region.code)}
                            className="p-1 text-muted-foreground hover:text-success"
                            title="Restore for this region"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => hideSlabForRegion(slab.id, region.code)}
                            className="p-1 text-muted-foreground hover:text-warning"
                            title="Hide for this region"
                          >
                            <EyeOff className="h-3.5 w-3.5" />
                          </button>
                        )
                      ) : (
                        <>
                          <button
                            onClick={() => duplicateSlab(slab.id)}
                            className="p-1 text-muted-foreground hover:text-foreground"
                            title="Duplicate"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onDelete(slab.id)}
                            className="p-1 text-muted-foreground hover:text-destructive"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}

            {regionExtras.map((ex, i) => (
              <tr key={ex.id} className="bg-regional/5 hover:bg-regional/10 group">
                <td className="excel-row-header tabular-nums !bg-regional/10 text-regional">
                  +{i + 1}
                </td>
                <td className="excel-cell p-0">
                  <EditableNumber
                    value={ex.gsrFrom}
                    onCommit={(v) => updateExtraSlab(ex.id, { gsrFrom: v ?? 0 })}
                    prefix="₹"
                    align="left"
                  />
                </td>
                <td className="excel-cell p-0">
                  <EditableNumber
                    value={ex.gsrTo}
                    allowNull
                    onCommit={(v) => updateExtraSlab(ex.id, { gsrTo: v })}
                    prefix="₹"
                    align="left"
                  />
                </td>
                <td className="excel-cell p-0">
                  <EditableNumber
                    value={ex.value}
                    onCommit={(v) => updateExtraSlab(ex.id, { value: v ?? 0 })}
                    prefix={unitPrefix}
                    suffix={unitSuffix}
                  />
                </td>
                <td className="excel-cell px-3">
                  <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-black bg-regional/15 text-regional uppercase tracking-widest">
                    {ex.regionCode} only
                  </span>
                </td>
                <td className="excel-cell text-center">
                  <button
                    onClick={() => deleteExtraSlab(ex.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}

            {tableSlabs.length === 0 && regionExtras.length === 0 && (
              <tr>
                <td className="excel-row-header">1</td>
                <td colSpan={5} className="excel-cell px-6 py-8 text-center text-muted-foreground italic text-[12px]">
                  No slabs yet. Click "Add Slab" above to begin.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}