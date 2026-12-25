import { useScheme } from "@/lib/inbill-store";
import {
  BLOCKS,
  DEFAULT_INBILL_PERIOD,
  REGIONS,
  getInBillPeriods,
  getInBillValue,
  getRegionInBillValue,
  makeInBillPeriodValuePatch,
  newInBillPeriod,
  type InBillPeriod,
  type InBillRow,
} from "@/lib/inbill-data";
import { EditableCell } from "./EditableCell";
import { VersionBar } from "@/components/scheme/VersionBar";
import { type TableId, useVersions } from "@/lib/scheme-versions-store";
import { cn } from "@/lib/utils";
import { Plus, Trash2, Globe, Check } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

const BLOCK_TO_TABLE: Record<string, TableId> = {
  "01_emulsions": "inbill_emulsions",
  "02_enamels": "inbill_enamels",
  "03_waterproofing": "inbill_waterproofing",
};

export function SchemeGrid() {
  const { letters, activeLetterId, activeBlockId, selectRow, selectedRowId, changes, selectedRegionCodes, setRegions } = useScheme();
  const letter = letters.find(l => l.id === activeLetterId)!;
  const baseRows = letter.rows;
  const block = BLOCKS.find((b) => b.id === activeBlockId)!;
  const tableId = BLOCK_TO_TABLE[activeBlockId] ?? "inbill_emulsions";

  const activeVersion = useVersions((s) =>
    (s.versionsByTable[tableId] ?? []).find((v) => v.id === s.activeByTable[tableId]) ??
      (s.versionsByTable[tableId] ?? [])[0] ?? null,
  );
  const stagePatchRow = useVersions((s) => s.stagePatchRow);
  const stageDeleteRow = useVersions((s) => s.stageDeleteRow);
  const stageAddRow = useVersions((s) => s.stageAddRow);
  const toggleInclude = useVersions((s) => s.toggleInclude);

  const isMasterVersion = !activeVersion || (activeVersion.regionCodes?.length ?? 0) === 0;

  // Decide whether the active version's overlay applies to the current view.
  // - Master: baseline editing.
  // - Non-master: applies only when every selected region is in scope.
  const overlayApplies = useMemo(() => {
    if (!activeVersion) return false;
    if (isMasterVersion) return true;
    if (selectedRegionCodes.length === 0) return false;
    return selectedRegionCodes.every((c) => activeVersion.regionCodes.includes(c));
  }, [activeVersion, isMasterVersion, selectedRegionCodes]);

  // Apply committed + pending version patches/deletes/additions on top of base rows
  // (only when overlay applies — otherwise show master baseline).
  const rows = useMemo<InBillRow[]>(() => {
    if (!activeVersion) return baseRows;
    // On master we still overlay PENDING (un-saved) edits so user sees their work;
    // committed patches/added/deleted don't exist on master (they're applied to base on Save).
    if (isMasterVersion) {
      const allDel = new Set<string>(activeVersion.pendingDeleted ?? []);
      const mergedPatches = { ...(activeVersion.pendingPatches ?? {}) };
      const patched = baseRows
        .filter((r) => !allDel.has(r.id))
        .map((r) => {
          const p = mergedPatches[r.id];
          return p ? ({ ...r, ...(p as Partial<InBillRow>) }) : r;
        });
      const added = ((activeVersion.pendingAdded ?? []) as unknown as InBillRow[]).filter(
        (r) => !allDel.has(r.id),
      );
      return [...patched, ...added];
    }
    if (!overlayApplies) return baseRows;
    const allDel = new Set<string>([
      ...(activeVersion.deletedRowIds ?? []),
      ...(activeVersion.pendingDeleted ?? []),
    ]);
    const mergedPatches: Record<string, Record<string, unknown>> = {
      ...(activeVersion.rowPatches ?? {}),
    };
    for (const [rid, p] of Object.entries(activeVersion.pendingPatches ?? {})) {
      mergedPatches[rid] = { ...(mergedPatches[rid] ?? {}), ...p };
    }
    const patched = baseRows
      .filter((r) => !allDel.has(r.id))
      .map((r) => {
        const p = mergedPatches[r.id];
        return p ? ({ ...r, ...(p as Partial<InBillRow>) }) : r;
      });
    const added = [
      ...((activeVersion.addedRows ?? []) as unknown as InBillRow[]),
      ...((activeVersion.pendingAdded ?? []) as unknown as InBillRow[]),
    ]
      .filter((r) => !allDel.has(r.id))
      .map((r) => (mergedPatches[r.id] ? ({ ...r, ...(mergedPatches[r.id] as Partial<InBillRow>) }) : r));
    return [...patched, ...added];
  }, [baseRows, activeVersion, isMasterVersion, overlayApplies]);

  const onScopeChange = useCallback(
    (codes: string[]) => setRegions(codes),
    [setRegions],
  );
  
  // Sort by subtype: Interior -> Exterior -> All
  const visibleRows = rows.filter((r) => {
    if (r.blockId !== activeBlockId) return false;
    if (selectedRegionCodes.length === 0) return r.regionScope === "ALL_28";
    
    // If it's a national row, it's always visible
    if (r.regionScope === "ALL_28") return true;
    
    // Keep natural order so new rows stay at the bottom
    return selectedRegionCodes.some(code => r.regionScope.includes(code));
  });

  const editedRowIds = new Set(changes.map((c) => c.rowId));
  const pendingPatches = activeVersion?.pendingPatches ?? {};
  const pendingAddedIds = new Set(
    ((activeVersion?.pendingAdded ?? []) as Array<{ id?: string }>).map((r) => r.id ?? ""),
  );
  const isRowDirty = (id: string) => Boolean(pendingPatches[id]) || pendingAddedIds.has(id);

  const selectedRegion = useMemo(() => {
    if (selectedRegionCodes.length === 1) {
      return REGIONS.find(r => r.code === selectedRegionCodes[0]);
    }
    return null;
  }, [selectedRegionCodes]);

  const writeRow = (row: InBillRow, patch: Partial<InBillRow>) => {
    stagePatchRow(tableId, row.id, patch as Record<string, unknown>);
  };

  const writeCell = (row: InBillRow, field: keyof InBillRow, value: unknown) => {
    stagePatchRow(tableId, row.id, { [field]: value });
  };

  const onDelete = (row: InBillRow) => {
    stageDeleteRow(tableId, row.id);
  };

  const onAdd = () => {
    const id = `r_${Date.now()}`;
    const newRow: InBillRow = {
      id,
      blockId: activeBlockId,
      category: "Luxury Emulsions",
      subtype: "Interior",
      product: "New Product",
      inbillPeriods: [DEFAULT_INBILL_PERIOD],
      periodValues: { [DEFAULT_INBILL_PERIOD.id]: 0 },
      p1_10: 0,
      p11_20: 0,
      p21_30: 0,
      regionScope: activeVersion?.regionCodes?.length ? activeVersion.regionCodes : "ALL_28",
      regionData: {},
    };
    stageAddRow(tableId, newRow as unknown as Record<string, unknown>);
    selectRow(id);
  };

  const writePeriodVal = (row: InBillRow, periodId: string, value: number) => {
    writeRow(row, makeInBillPeriodValuePatch(row, periodId, value));
  };

  // Per-region "regionData" overrides only meaningful on the master version.
  // Inside a non-master version, all regions in scope share the version's period values.
  const writeRegionVal = (row: InBillRow, periodId: string, value: number) => {
    if (!overlayApplies || isMasterVersion) {
      if (!selectedRegion) return;
      const cur =
        row.regionData?.[selectedRegion.code] ??
        Object.fromEntries(getInBillPeriods(row).map((p) => [p.id, getInBillValue(row, p.id)]));
      writeRow(row, {
        regionData: { ...row.regionData, [selectedRegion.code]: { ...cur, [periodId]: value } },
      });
    } else {
      writePeriodVal(row, periodId, value);
    }
  };

  const addPeriodColumn = (row: InBillRow) => {
    const periods = getInBillPeriods(row);
    const next = newInBillPeriod(periods.length);
    writeRow(row, {
      inbillPeriods: [...periods, next],
      periodValues: { ...(row.periodValues ?? {}), [next.id]: 0 },
    });
  };

  const updatePeriodColumn = (row: InBillRow, period: InBillPeriod, patch: Partial<InBillPeriod>) => {
    writeRow(row, {
      inbillPeriods: getInBillPeriods(row).map((p) => (p.id === period.id ? { ...p, ...patch } : p)),
    });
  };

  const isAllIndia = selectedRegionCodes.length === 0;

  // Include-in-letter summary for the current scope (non-master only)
  const includeSummary = useMemo(() => {
    if (isMasterVersion || !activeVersion) return null;
    const codes = activeVersion.regionCodes;
    const inc = codes.filter((c) => activeVersion.included[c] ?? true).length;
    return { inc, total: codes.length };
  }, [activeVersion, isMasterVersion]);

  const toggleSelectedRegionInclude = () => {
    if (!activeVersion || isMasterVersion || !selectedRegion) return;
    toggleInclude(tableId, selectedRegion.code);
  };
  const selectedRegionIncluded =
    !isMasterVersion && activeVersion && selectedRegion
      ? (activeVersion.included[selectedRegion.code] ?? true)
      : true;

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-white">
      <VersionBar
        tableId={tableId}
        defaultTitle={`${block.label} — Master`}
        onScopeChange={onScopeChange}
      />
      {/* Excel Header Information */}
      <div className="px-4 py-2 border-b border-border bg-[#F8F9FA] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Super Category</span>
            <h1 className="text-sm font-black text-foreground">{block.label}</h1>
          </div>
          <div className="h-8 w-[1px] bg-border mx-2" />
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Viewing Context</span>
            <span className={cn(
              "text-[12px] font-bold flex items-center gap-1",
              isAllIndia ? "text-success" : "text-primary"
            )}>
              <span className={cn("h-1.5 w-1.5 rounded-full", isAllIndia ? "bg-success" : "bg-primary")} />
              {selectedRegion ? `${selectedRegion.name} Overrides` : isAllIndia ? "All India Master" : `${selectedRegionCodes.length} Regions Selected`}
            </span>
          </div>
          {includeSummary && (
            <>
              <div className="h-8 w-[1px] bg-border mx-2" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">In Letter</span>
                <span className="text-[12px] font-bold text-foreground">
                  {includeSummary.inc}/{includeSummary.total} regions
                </span>
              </div>
            </>
          )}
          {selectedRegion && !isMasterVersion && activeVersion?.regionCodes.includes(selectedRegion.code) && (
            <button
              onClick={toggleSelectedRegionInclude}
              className={cn(
                "h-7 inline-flex items-center gap-1.5 px-2 rounded border text-[11px] font-bold transition",
                selectedRegionIncluded
                  ? "bg-primary/5 border-primary/30 text-primary"
                  : "bg-muted border-border text-muted-foreground line-through",
              )}
              title="Toggle include in letter for this region"
            >
              <span
                className={cn(
                  "h-3.5 w-3.5 rounded-sm border flex items-center justify-center shrink-0",
                  selectedRegionIncluded ? "bg-primary border-primary" : "border-border bg-white",
                )}
              >
                {selectedRegionIncluded && <Check className="h-2.5 w-2.5 text-white" />}
              </span>
              Include {selectedRegion.code} in letter
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onAdd}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground px-3 py-1 text-[12px] font-bold hover:bg-primary/90 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" /> Add New Row
          </button>
        </div>
      </div>

      {/* Spreadsheet Workspace */}
      <div className="flex-1 overflow-auto relative">
        <table className="excel-grid w-full">
          <thead>
            {/* Excel Column Headers (A, B, C...) */}
            <tr className="sticky top-0 z-20 h-6">
              <th className="excel-row-header !bg-[#E6E6E6]"></th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-10"></th>
              <th className="excel-header-cell !bg-[#E6E6E6] min-w-[180px]">A</th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-32">B</th>
              <th className="excel-header-cell !bg-[#E6E6E6] min-w-[280px]">C</th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-40">D</th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-20"></th>
            </tr>
            {/* Functional Column Headers */}
            <tr className="sticky top-[24px] z-20 h-7">
              <th className="excel-row-header !bg-[#E6E6E6]">#</th>
              <th className="excel-header-cell w-10">
                <Globe className="h-3 w-3 mx-auto" />
              </th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">Category</th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">Subtype</th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">Products</th>
              <th className="excel-header-cell text-[#333] font-bold uppercase tracking-tighter">
                 {selectedRegion ? `${selectedRegion.code} BILLING` : "Billing Overrides"}
              </th>
              <th className="excel-header-cell"></th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, i) => {
              const edited = editedRowIds.has(row.id);
              const selected = selectedRowId === row.id;
              const dirty = isRowDirty(row.id);
              return (
                <tr
                  key={row.id}
                  onClick={() => selectRow(row.id)}
                  className={cn(
                    "group transition-colors",
                    selected ? "bg-primary/5" : dirty ? "bg-amber-50 hover:bg-amber-100/60" : "hover:bg-muted/30",
                  )}
                >
                  {/* Row Number */}
                  <td className="excel-row-header tabular-nums">
                    {i + 1}
                  </td>
                  {/* Edit Indicator */}
                  <td className="excel-cell text-center">
                    {edited && (
                      <div className="h-2 w-2 rounded-full bg-primary mx-auto animate-pulse" title="Modified" />
                    )}
                  </td>
                  {/* Category */}
                  <td className={cn("excel-cell", selected && selectedRowId === row.id && "excel-cell-active")}>
                    <EditableCell 
                      value={row.category} 
                      onChange={(v) => writeCell(row, "category", v)} 
                      className="font-semibold"
                    />
                  </td>
                  {/* Subtype */}
                  <td className={cn("excel-cell", selected && selectedRowId === row.id && "excel-cell-active")}>
                    <EditableCell value={row.subtype} onChange={(v) => writeCell(row, "subtype", v)} />
                  </td>
                  {/* Products */}
                  <td className={cn("excel-cell px-3 py-1", selected && selectedRowId === row.id && "excel-cell-active")}>
                    <EditableCell
                      value={row.product}
                      onChange={(v) => writeCell(row, "product", v)}
                      className="font-bold"
                    />
                  </td>
                  {/* Billing Values */}
                  <td className={cn("excel-cell px-3", selected && selectedRowId === row.id && "excel-cell-active")}>
                    {selectedRegion ? (
                      overlayApplies && !isMasterVersion ? (
                        // Non-master version: shared value for every region in scope
                       <InlineMasterVals
                          row={row}
                          onWrite={(periodId, v) => writeRegionVal(row, periodId, Number(v))}
                        />
                      ) : (
                        <InlineRegionVals
                          row={row}
                          regionCode={selectedRegion.code}
                          onWrite={writeRegionVal}
                        />
                      )
                    ) : isAllIndia ? (
                      <InlineMasterVals
                        row={row}
                        onWrite={(periodId, v) => writePeriodVal(row, periodId, Number(v))}
                      />
                    ) : (
                      <div className="text-[10px] font-bold text-muted-foreground italic text-center py-1">
                        Pick a single region to edit values inline
                      </div>
                    )}
                  </td>
                  {/* Actions */}
                  <td className="excel-cell text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(row);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive p-1 transition"
                      title="Delete row"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {visibleRows.length === 0 && (
              <tr>
                <td className="excel-row-header">1</td>
                <td colSpan={6} className="excel-cell px-6 py-12 text-center text-muted-foreground italic">
                  Empty section. Click "Add New Row" to begin building the scheme.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function InlineRegionVals({
  row,
  regionCode,
  onWrite,
}: {
  row: InBillRow;
  regionCode: string;
  onWrite: (row: InBillRow, periodId: string, value: number) => void;
}) {
  const periods = getInBillPeriods(row);
  const period = periods[0];
  if (!period) return null;
  const overridden = !!row.regionData?.[regionCode];
  const value = Number(row.regionData?.[regionCode]?.[period.id] ?? getInBillValue(row, period.id)) || 0;
  return (
    <SimpleValueCell
      value={value}
      onChange={(v) => onWrite(row, period.id, v)}
      tone={overridden ? "primary" : "muted"}
    />
  );
}

function InlineMasterVals({
  row,
  onWrite,
}: {
  row: InBillRow;
  onWrite: (periodId: string, value: number) => void;
}) {
  const periods = getInBillPeriods(row);
  const period = periods[0];
  if (!period) return null;
  return (
    <SimpleValueCell
      value={getInBillValue(row, period.id)}
      onChange={(v) => onWrite(period.id, v)}
      tone="primary"
    />
  );
}

function SimpleValueCell({
  value,
  onChange,
  tone,
}: {
  value: number;
  onChange: (value: number) => void;
  tone: "primary" | "muted";
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  if (editing) {
    return (
      <input
        autoFocus
        type="number"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setEditing(false);
          if (draft !== String(value)) onChange(Number(draft) || 0);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") {
            setDraft(String(value));
            setEditing(false);
          }
        }}
        onFocus={(e) => e.currentTarget.select()}
        className={cn(
          "w-16 bg-transparent outline-none border-0 p-0 m-0 font-bold text-[13px] tabular-nums",
          tone === "primary" ? "text-primary" : "text-muted-foreground",
        )}
      />
    );
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className={cn(
        "text-left font-bold text-[13px] cursor-cell",
        tone === "primary" ? "text-primary" : "text-muted-foreground",
      )}
    >
      {value}% (Full)
    </button>
  );
}
