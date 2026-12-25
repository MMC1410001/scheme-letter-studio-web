import { useScheme } from "@/lib/scheme-store";
import { Activity, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

function relTime(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 5) return "just now";
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export function LiveDelta() {
  const { changes, revertChange, clearAllChanges } = useScheme();

  return (
    <div className="h-full flex flex-col bg-white border border-border rounded-xl overflow-hidden shadow-sm">
      <div className="px-4 py-3 border-b border-border bg-[#F8F9FA] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-primary" />
          <span className="text-[11px] font-black uppercase tracking-widest">Live Delta</span>
        </div>
        {changes.length > 0 && (
          <button
            onClick={clearAllChanges}
            className="text-[10px] font-bold text-muted-foreground hover:text-destructive uppercase"
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto p-2 space-y-1">
        {changes.length === 0 ? (
          <div className="text-center py-12 px-4">
            <div className="text-[11px] font-bold text-muted-foreground mb-1">No changes yet</div>
            <div className="text-[10px] text-muted-foreground/60 leading-relaxed">
              Edit a slab to see the live change feed.
            </div>
          </div>
        ) : (
          changes.map((c) => (
            <div
              key={c.id}
              className="group rounded-md border border-border bg-white p-2.5 hover:border-primary/30 transition"
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded",
                      c.changeType === "OVERRIDE" && "bg-regional/10 text-regional",
                      c.changeType === "EDIT" && "bg-primary/10 text-primary",
                      c.changeType === "CREATE" && "bg-success/10 text-success",
                      c.changeType === "DELETE" && "bg-destructive/10 text-destructive",
                      c.changeType === "HIDE" && "bg-warning/15 text-warning",
                      c.changeType === "UNHIDE" && "bg-success/10 text-success"
                    )}
                  >
                    {c.changeType}
                  </span>
                  <span className="text-[9px] text-muted-foreground font-semibold">
                    {c.changedBy.name} · {relTime(c.timestamp)}
                  </span>
                </div>
                <button
                  onClick={() => revertChange(c.id)}
                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition"
                  title="Dismiss"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              <div className="text-[11px] text-foreground font-medium leading-snug">
                {c.label}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}