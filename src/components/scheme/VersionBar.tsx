import { useEffect, useMemo, useState } from "react";
import { useVersions, type TableId } from "@/lib/scheme-versions-store";
import { useAllRegions } from "@/lib/all-regions";
import { RegionMultiSelect } from "./RegionMultiSelect";
import { cn } from "@/lib/utils";
import { ChevronDown, Plus, Check, AlertTriangle, X, Save } from "lucide-react";
import { useScheme as useSchemeStore } from "@/lib/scheme-store";
import { useScheme as useInBillStore } from "@/lib/inbill-store";
import type { InBillRow } from "@/lib/inbill-data";
import { type SlabTableId, type ValueSlab } from "@/lib/scheme-data";

interface Props {
  tableId: TableId;
  defaultTitle: string;
  /** Called with the active version's scope so the underlying editor can filter to it. */
  onScopeChange?: (regionCodes: string[]) => void;
  /** Called when the active version changes (id). */
  onActiveChange?: (versionId: string) => void;
}

export function VersionBar({ tableId, defaultTitle, onScopeChange, onActiveChange }: Props) {
  const ensureBaseline = useVersions((s) => s.ensureBaseline);
  const versions = useVersions((s) => s.versionsByTable[tableId] ?? []);
  const activeId = useVersions((s) => s.activeByTable[tableId]);
  const setActive = useVersions((s) => s.setActive);
  const createVersion = useVersions((s) => s.createVersion);
  const updateActive = useVersions((s) => s.updateActive);
  const toggleInclude = useVersions((s) => s.toggleInclude);
  const removeVersion = useVersions((s) => s.removeVersion);
  const commitPending = useVersions((s) => s.commitPending);
  const discardPending = useVersions((s) => s.discardPending);
  const pendingCount = useVersions((s) =>
    Object.keys(s.versionsByTable[tableId]?.find((v) => v.id === s.activeByTable[tableId])?.pendingPatches ?? {}).length +
    (s.versionsByTable[tableId]?.find((v) => v.id === s.activeByTable[tableId])?.pendingDeleted?.length ?? 0) +
    (s.versionsByTable[tableId]?.find((v) => v.id === s.activeByTable[tableId])?.pendingAdded?.length ?? 0),
  );

  // Direct scheme-store handles for master commits (value_slabs only)
  const baseSlabs = useSchemeStore((s) => s.slabs);
  const updateSlabValue = useSchemeStore((s) => s.updateSlabValue);
  const updateSlabRange = useSchemeStore((s) => s.updateSlabRange);
  const deleteSlab = useSchemeStore((s) => s.deleteSlab);
  const addSlabBase = useSchemeStore((s) => s.addSlab);
  // Untyped accessor to append a synthetic change record for non-master saves
  const schemeSet = useSchemeStore.setState;

  // In-bill master commit handles (write back to the inbill-store so deltas log).
  const inbillUpdateRow = useInBillStore((s) => s.updateRow);
  const inbillDeleteRow = useInBillStore((s) => s.deleteRow);
  const inbillAddRowSet = useInBillStore.setState;

  const REGIONS = useAllRegions();

  useEffect(() => {
    ensureBaseline(tableId, defaultTitle);
  }, [tableId, defaultTitle, ensureBaseline]);

  const active = useMemo(
    () => versions.find((v) => v.id === activeId) ?? versions[0] ?? null,
    [versions, activeId],
  );

  useEffect(() => {
    if (active) {
      onActiveChange?.(active.id);
    }
  }, [active?.id, onActiveChange]);

  const [openVersions, setOpenVersions] = useState(false);
  const [creating, setCreating] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftScope, setDraftScope] = useState<string[]>([]);
  const [overlap, setOverlap] = useState<string[]>([]);

  if (!active) return null;

  const isMaster = active.regionCodes.length === 0;

  const onSave = () => {
    const res = commitPending(tableId);
    if (res.count === 0) return;
    if (tableId === "value_slabs") {
      if (res.isMaster) {
        // Apply patches to base via scheme-store (records individual deltas)
        for (const [rid, patch] of Object.entries(res.patches)) {
          const slab = baseSlabs.find((s) => s.id === rid);
          if (!slab) continue;
          const p = patch as Partial<ValueSlab>;
          if (p.value !== undefined) updateSlabValue(rid, p.value as number);
          if (p.gsrFrom !== undefined || p.gsrTo !== undefined) {
            updateSlabRange(
              rid,
              (p.gsrFrom as number) ?? slab.gsrFrom,
              p.gsrTo !== undefined ? (p.gsrTo as number | null) : slab.gsrTo,
            );
          }
        }
        for (const rid of res.deleted) deleteSlab(rid);
        for (const row of res.added) {
          const r = row as unknown as ValueSlab;
          addSlabBase(r.tableId as SlabTableId);
        }
      } else {
        // Non-master: record a single summary change in scheme-store delta log
        schemeSet((s) => {
          const ch = {
            id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            tableId: "gsr_to_cn_rupees" as SlabTableId,
            field: "version_save",
            oldValue: null,
            newValue: null,
            changedBy: { name: "Aarav S.", role: "HO_MAKER" },
            changeType: "EDIT" as const,
            timestamp: new Date().toISOString(),
            label: `${defaultTitle} / ${active.label} — saved ${res.count} change${res.count === 1 ? "" : "s"} for ${active.regionCodes.length} region${active.regionCodes.length === 1 ? "" : "s"}`,
          };
          return { changes: [ch, ...s.changes] };
        });
      }
    } else if (
      tableId === "inbill_emulsions" ||
      tableId === "inbill_enamels" ||
      tableId === "inbill_waterproofing"
    ) {
      if (res.isMaster) {
        for (const [rid, patch] of Object.entries(res.patches)) {
          inbillUpdateRow(rid, patch as Partial<InBillRow>);
        }
        for (const rid of res.deleted) inbillDeleteRow(rid);
        if (res.added.length) {
          inbillAddRowSet((s) => ({
            letters: s.letters.map((l) =>
              l.id === s.activeLetterId
                ? {
                    ...l,
                    rows: [...l.rows, ...(res.added as unknown as InBillRow[])],
                    updatedAt: new Date().toISOString(),
                  }
                : l,
            ),
          }));
        }
      } else {
        // Non-master: record a summary delta into the inbill change log
        inbillAddRowSet((s) => {
          const ch = {
            id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            rowId: "__version__",
            blockId: tableId,
            field: "version_save",
            oldValue: null,
            newValue: null,
            changedBy: { name: "Aarav S.", role: "HO_MAKER" },
            changeType: "EDIT" as const,
            timestamp: new Date().toISOString(),
            reason: `${defaultTitle} / ${active.label} — saved ${res.count} change${res.count === 1 ? "" : "s"} for ${active.regionCodes.length} region${active.regionCodes.length === 1 ? "" : "s"}`,
          };
          return { changes: [ch, ...s.changes] };
        });
      }
    } else {
      // Other tables: just record a summary delta
      schemeSet((s) => {
        const ch = {
          id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          tableId: "gsr_to_cn_rupees" as SlabTableId,
          field: "version_save",
          oldValue: null,
          newValue: null,
          changedBy: { name: "Aarav S.", role: "HO_MAKER" },
          changeType: "EDIT" as const,
          timestamp: new Date().toISOString(),
          label: `${defaultTitle} / ${active.label} — saved ${res.count} change${res.count === 1 ? "" : "s"}`,
        };
        return { changes: [ch, ...s.changes] };
      });
    }
  };

  const startCreate = () => {
    setCreating(true);
    setDraftTitle(`${defaultTitle} ${nextLabelGuess(versions.length + 1)}`);
    setDraftScope([]);
    setOverlap([]);
  };

  const commitCreate = () => {
    if (draftScope.length === 0) {
      setOverlap(["__empty__"]);
      return;
    }
    const res = createVersion(tableId, { title: draftTitle.trim() || defaultTitle, regionCodes: draftScope });
    if (!res.ok) {
      setOverlap(res.overlap);
      return;
    }
    setCreating(false);
    setOverlap([]);
  };

  const regionName = (code: string) => REGIONS.find((r) => r.code === code)?.name ?? code;

  return (
    <div className="border-b border-border bg-white shrink-0">
      {/* Top row: version dropdown, title, +New */}
      <div className="px-4 py-2 flex items-center gap-3 flex-wrap">
        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
          Version
        </span>
        <div className="relative">
          <button
            onClick={() => setOpenVersions((o) => !o)}
            className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-md border border-border bg-white text-[12px] font-bold hover:bg-muted/30"
          >
            <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded bg-primary/10 text-primary text-[10px] font-black">
              {active.label}
            </span>
            <span className="truncate max-w-[180px]">{active.title}</span>
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          </button>
          {openVersions && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setOpenVersions(false)} />
              <div className="absolute z-40 mt-1 w-[280px] bg-white border border-border rounded-md shadow-lg py-1">
                {versions.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      setActive(tableId, v.id);
                      setOpenVersions(false);
                    }}
                    className={cn(
                      "w-full flex items-center gap-2 px-3 py-1.5 text-left text-[12px] hover:bg-muted/40",
                      v.id === active.id && "bg-primary/5",
                    )}
                  >
                    <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded bg-primary/10 text-primary text-[10px] font-black">
                      {v.label}
                    </span>
                    <span className="flex-1 truncate font-semibold">{v.title}</span>
                    <span className="text-[9px] text-muted-foreground">
                      {v.regionCodes.length === 0 ? "All India" : `${v.regionCodes.length} regions`}
                    </span>
                    {v.id === active.id && <Check className="h-3 w-3 text-primary" />}
                  </button>
                ))}
                <div className="border-t border-border mt-1 pt-1">
                  <button
                    onClick={() => {
                      setOpenVersions(false);
                      startCreate();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-[12px] font-bold text-primary hover:bg-primary/5"
                  >
                    <Plus className="h-3 w-3" /> New version
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="h-6 w-[1px] bg-border" />

        <input
          value={active.title}
          onChange={(e) => updateActive(tableId, { title: e.target.value })}
          className="flex-1 min-w-[180px] h-8 px-2 rounded border border-border bg-white text-[12px] font-bold focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder="Version title (shown in letter)"
        />

        {!isMaster && versions.length > 1 && (
          <button
            onClick={() => {
              if (confirm(`Delete ${active.label} (${active.title})?`)) {
                removeVersion(tableId, active.id);
              }
            }}
            className="h-8 px-2 rounded-md border border-border text-[11px] font-bold text-destructive hover:bg-destructive/5"
          >
            Delete version
          </button>
        )}

        <button
          onClick={onSave}
          disabled={pendingCount === 0}
          className={cn(
            "h-8 px-3 rounded-md inline-flex items-center gap-1.5 text-[12px] font-bold transition",
            pendingCount === 0
              ? "bg-muted text-muted-foreground cursor-not-allowed"
              : "bg-primary text-primary-foreground hover:opacity-90",
          )}
          title={pendingCount === 0 ? "No unsaved changes" : `Save ${pendingCount} pending change${pendingCount === 1 ? "" : "s"}`}
        >
          <Save className="h-3.5 w-3.5" />
          Save changes
          {pendingCount > 0 && (
            <span className="ml-1 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded bg-white/20 text-[10px] font-black">
              {pendingCount}
            </span>
          )}
        </button>
        {pendingCount > 0 && (
          <button
            onClick={() => discardPending(tableId)}
            className="h-8 px-2 rounded-md border border-border text-[11px] font-bold text-muted-foreground hover:text-destructive hover:bg-destructive/5"
            title="Discard pending changes"
          >
            Discard
          </button>
        )}
      </div>

      {/* Scope + include row */}
      <div className="px-4 pb-2 flex items-start gap-3 flex-wrap">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
            {isMaster ? "Scope (master)" : "Scope"}
          </span>
          {isMaster ? (
            <span className="h-9 inline-flex items-center px-3 text-[12px] font-bold text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success mr-2" />
              All India — applies wherever no version owns the region
            </span>
          ) : (
            <RegionMultiSelect
              selected={active.regionCodes}
              onChange={(codes) => updateActive(tableId, { regionCodes: codes })}
            />
          )}
        </div>

        {!isMaster && active.regionCodes.length > 0 && (
          <div className="flex-1 min-w-[260px]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Include in letter
              </span>
              <div className="flex items-center gap-2 text-[10px] font-bold">
                <button
                  className="text-primary hover:underline"
                  onClick={() => active.regionCodes.forEach((c) => toggleInclude(tableId, c, true))}
                >
                  Include all
                </button>
                <span className="text-muted-foreground">·</span>
                <button
                  className="text-muted-foreground hover:text-foreground hover:underline"
                  onClick={() => active.regionCodes.forEach((c) => toggleInclude(tableId, c, false))}
                >
                  Exclude all
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-[60px] overflow-auto">
              {active.regionCodes.map((code) => {
                const inc = active.included[code] ?? true;
                return (
                  <button
                    key={code}
                    onClick={() => toggleInclude(tableId, code)}
                    className={cn(
                      "h-6 inline-flex items-center gap-1 pl-1 pr-2 rounded text-[10px] font-bold border transition-colors",
                      inc
                        ? "bg-primary/5 border-primary/30 text-primary"
                        : "bg-muted text-muted-foreground line-through border-border",
                    )}
                  >
                    <span
                      className={cn(
                        "h-3.5 w-3.5 rounded-sm border flex items-center justify-center shrink-0",
                        inc ? "bg-primary border-primary" : "border-border bg-white",
                      )}
                    >
                      {inc && <Check className="h-2.5 w-2.5 text-white" />}
                    </span>
                    {regionName(code)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Create-version inline panel */}
      {creating && (
        <div className="border-t border-border bg-primary/5 px-4 py-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-widest text-primary">
              New version
            </span>
            <button
              onClick={() => {
                setCreating(false);
                setOverlap([]);
              }}
              className="p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Version title"
              className="flex-1 min-w-[200px] h-8 px-2 rounded border border-border bg-white text-[12px] font-bold focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <RegionMultiSelect selected={draftScope} onChange={setDraftScope} />
            <button
              onClick={commitCreate}
              className="h-8 px-3 rounded-md bg-primary text-white text-[12px] font-bold hover:opacity-90"
            >
              Save version
            </button>
          </div>
          {overlap.length > 0 && (
            <div className="flex items-start gap-2 text-[11px] text-destructive bg-destructive/5 border border-destructive/20 rounded px-2 py-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              {overlap[0] === "__empty__" ? (
                <span>Pick at least one region for this version.</span>
              ) : (
                <span>
                  These regions already belong to another version (no overlap allowed):{" "}
                  <span className="font-bold">{overlap.map(regionName).join(", ")}</span>
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function nextLabelGuess(n: number) {
  return `v${n}`;
}
