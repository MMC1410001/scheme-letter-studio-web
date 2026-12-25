import { useScheme } from "@/lib/inbill-store";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { useExtraSchemes, diffEarlyBird, diffPremLux, diffSeasonal, diffVolume } from "@/lib/extra-schemes-store";
import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { Undo2, Activity } from "lucide-react";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const FIELD_LABELS: Record<string, string> = {
  category: "Category",
  subtype: "Subtype",
  product: "Product",
  p1_10: "1–10th %",
  p11_20: "11–20th %",
  p21_30: "21–30th %",
  regionScope: "Region Scope",
  row: "Row",
};

export function LiveDelta() {
  const { changes, letters, activeLetterId, revertChange, clearAllChanges, selectRow } = useScheme();
  const slabChanges = useSlabs((s) => s.changes);
  const clearSlabChanges = useSlabs((s) => s.clearAllChanges);
  const earlyBird = useExtraSchemes((s) => s.earlyBird);
  const baselineEarly = useExtraSchemes((s) => s.baselineEarly);
  const premium = useExtraSchemes((s) => s.premium);
  const baselinePremium = useExtraSchemes((s) => s.baselinePremium);
  const luxury = useExtraSchemes((s) => s.luxury);
  const baselineLuxury = useExtraSchemes((s) => s.baselineLuxury);
  const seasonal = useExtraSchemes((s) => s.seasonal);
  const baselineSeasonal = useExtraSchemes((s) => s.baselineSeasonal);
  const volume = useExtraSchemes((s) => s.volume);
  const baselineVolume = useExtraSchemes((s) => s.baselineVolume);
  const earlyEntries = useMemo(
    () => diffEarlyBird(baselineEarly, earlyBird),
    [baselineEarly, earlyBird]
  );
  const premEntries = useMemo(
    () => diffPremLux("premium", baselinePremium, premium),
    [baselinePremium, premium]
  );
  const luxEntries = useMemo(
    () => diffPremLux("luxury", baselineLuxury, luxury),
    [baselineLuxury, luxury]
  );
  const seasonalEntries = useMemo(
    () => diffSeasonal(baselineSeasonal, seasonal),
    [baselineSeasonal, seasonal]
  );
  const volumeEntries = useMemo(
    () => diffVolume(baselineVolume, volume),
    [baselineVolume, volume]
  );
  const extraEntries = useMemo(
    () => [...earlyEntries, ...premEntries, ...luxEntries, ...seasonalEntries, ...volumeEntries],
    [earlyEntries, premEntries, luxEntries, seasonalEntries, volumeEntries]
  );
  const letter = letters.find(l => l.id === activeLetterId)!;
  const rows = letter.rows;
  const totalCount = changes.length + extraEntries.length + slabChanges.length;

  const formatVal = (v: any, oldValue?: any) => {
    if (v === null || v === undefined) return "None";
    
    // Detailed Region Data Comparison
    if (typeof v === "object" && !Array.isArray(v)) {
      // If it's a single region object (p1_10, etc.)
      if (v.p1_10 !== undefined) return `${v.p1_10}%`;

      // If it's the whole regionData map
      const changes: string[] = [];
      const oldMap = oldValue || {};
      const newMap = v;

      // Find changed regions
      Object.keys(newMap).forEach(code => {
        const oldReg = oldMap[code] || {};
        const newReg = newMap[code];
        if (JSON.stringify(oldReg) !== JSON.stringify(newReg)) {
          changes.push(`${code}: ${newReg.p1_10}%`);
        }
      });

      if (changes.length === 0) return "No regional changes";
      if (changes.length > 2) return `${changes.slice(0, 2).join(", ")} + ${changes.length - 2} more`;
      return changes.join(", ");
    }
    
    return String(v);
  };

  return (
    <aside className="w-[340px] shrink-0 border-l border-border bg-card flex flex-col">
      <div className="px-4 py-4 border-b border-border flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Live Delta</h2>
            <span className="inline-flex items-center rounded-full bg-primary/10 text-primary px-2 py-0.5 text-[11px] font-medium">
              {totalCount}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">Unsaved changes vs baseline</div>
        </div>
        {totalCount > 0 && (
          <button
            onClick={() => { clearAllChanges(); clearSlabChanges(); }}
            className="text-[11px] text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto">
        {totalCount === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="mx-auto h-10 w-10 rounded-full bg-muted flex items-center justify-center">
              <Activity className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="mt-3 text-sm font-medium text-foreground">No changes yet</div>
            <div className="mt-1 text-[12px] text-muted-foreground">
              Edits to the grid appear here in real time.
            </div>
          </div>
        ) : (
          <>
          <ol className="divide-y divide-border">
            {changes.map((c) => {
              const row = rows.find((r) => r.id === c.rowId);
              const isCreate = c.changeType === "CREATE";
              const isDelete = c.changeType === "DELETE";
              return (
                <li
                  key={c.id}
                  className="px-4 py-3 hover:bg-muted/40 cursor-pointer group"
                  onClick={() => selectRow(c.rowId)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span
                          className={cn(
                            "inline-block h-1.5 w-1.5 rounded-full",
                            isCreate && "bg-success",
                            isDelete && "bg-destructive",
                            !isCreate && !isDelete && "bg-primary",
                          )}
                        />
                        <span className="font-medium text-foreground/80">{c.changedBy.name}</span>
                        <span>·</span>
                        <span>{timeAgo(c.timestamp)}</span>
                      </div>
                      <div className="mt-1 text-[12px] text-foreground truncate">
                        {row?.category ?? "Row"} {row?.subtype ? `/ ${row.subtype}` : ""}
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {FIELD_LABELS[c.field] ?? c.field}
                        {c.changeType === "EDIT" && (
                          <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-1">
                            <span className="font-medium text-foreground/70 uppercase tracking-tighter">{c.field}:</span>
                            <span className="line-through opacity-50">{formatVal(c.oldValue)}</span>
                            <span className="text-primary font-bold">{formatVal(c.newValue, c.oldValue)}</span>
                          </div>
                        )}
                        {isCreate && <span className="text-success ml-1">· new row</span>}
                        {isDelete && <span className="text-destructive ml-1">· deleted</span>}
                      </div>
                    </div>
                    {c.changeType === "EDIT" && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          revertChange(c.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground transition p-1"
                        title="Revert"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {slabChanges.length > 0 && (
            <ol className="divide-y divide-border border-t border-border">
              {slabChanges.map((c) => {
                const isCreate = c.changeType === "CREATE";
                const isDelete = c.changeType === "DELETE";
                return (
                  <li key={c.id} className="px-4 py-3 hover:bg-muted/40">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span
                            className={cn(
                              "inline-block h-1.5 w-1.5 rounded-full",
                              isCreate && "bg-success",
                              isDelete && "bg-destructive",
                              !isCreate && !isDelete && "bg-primary",
                            )}
                          />
                          <span className="font-medium text-foreground/80">{c.changedBy.name}</span>
                          <span>·</span>
                          <span>{timeAgo(c.timestamp)}</span>
                        </div>
                        <div className="mt-1 text-[12px] text-foreground truncate">{c.label}</div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {c.field}
                          {c.regionCode && <span className="ml-1">· {c.regionCode}</span>}
                          {isCreate && <span className="text-success ml-1">· new</span>}
                          {isDelete && <span className="text-destructive ml-1">· deleted</span>}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {extraEntries.length > 0 && (
            <ol className="divide-y divide-border border-t border-border">
              {extraEntries.map((e) => {
                const isCreate = e.kind === "CREATE";
                const isDelete = e.kind === "DELETE";
                return (
                  <li key={e.id} className="px-4 py-3 hover:bg-muted/40">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span
                            className={cn(
                              "inline-block h-1.5 w-1.5 rounded-full",
                              isCreate && "bg-success",
                              isDelete && "bg-destructive",
                              !isCreate && !isDelete && "bg-primary"
                            )}
                          />
                          <span className="font-medium text-foreground/80">Aarav S.</span>
                          <span>·</span>
                          <span>just now</span>
                        </div>
                        <div className="mt-1 text-[12px] text-foreground truncate">
                          <span className="font-semibold">{e.scope}</span>
                          {e.path && (
                            <span className="text-muted-foreground"> — {e.path}</span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {e.field}
                          {e.kind === "EDIT" && (
                            <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-1">
                              <span className="font-medium text-foreground/70 uppercase tracking-tighter">
                                {e.field}:
                              </span>
                              <span className="line-through opacity-50 truncate">{e.oldValue}</span>
                              <span className="text-primary font-bold truncate">{e.newValue}</span>
                            </div>
                          )}
                          {isCreate && <span className="text-success ml-1">· new</span>}
                          {isDelete && <span className="text-destructive ml-1">· deleted</span>}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          </>
        )}
      </div>
    </aside>
  );
}
