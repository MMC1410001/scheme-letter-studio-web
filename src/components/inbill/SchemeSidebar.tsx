import { useScheme } from "@/lib/inbill-store";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { useExtraSchemes } from "@/lib/extra-schemes-store";
import { BLOCKS, REGIONS } from "@/lib/inbill-data";
import { cn } from "@/lib/utils";
import { FileText, Layers, Globe, Filter, Check, Lock, GripVertical, Plus } from "lucide-react";
import { useState } from "react";
import { AddRegionModal } from "./AddRegionModal";

export function SchemeSidebar() {
  const { activeBlockId, setBlock, changes, letters, activeLetterId, cloneLetter, selectedRegionCodes, setRegions, groupOrder, moveGroup, customRegions, schemeImages } = useScheme();
  const slabCount = useSlabs((s) => s.slabs.length);
  const slabChanges = useSlabs((s) => s.changes.length);
  const extra = useExtraSchemes();
  const letter = letters.find(l => l.id === activeLetterId)!;
  const rows = letter.rows;
  const cycle = letter.cycle;
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [addRegionOpen, setAddRegionOpen] = useState(false);
  const allRegions = [...REGIONS, ...customRegions];

  const toggleRegion = (code: string) => {
    if (code === "ALL") {
      setRegions([]);
      return;
    }
    // Single-select: clicking the active region clears it (back to All India),
    // otherwise replaces selection with just this region.
    if (selectedRegionCodes.length === 1 && selectedRegionCodes[0] === code) {
      setRegions([]);
    } else {
      setRegions([code]);
    }
  };

  const isAllIndia = selectedRegionCodes.length === 0;

  return (
    <aside className="w-72 shrink-0 bg-[#F8F9FA] border-r border-border flex flex-col overflow-hidden">
      <div className="p-4 border-b border-border bg-white">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-[10px] font-black text-muted-foreground uppercase tracking-widest">
            <Layers className="h-3 w-3 text-primary" />
            Current Cycle
          </div>
          <button 
            onClick={() => cloneLetter(letter.id)}
            className="text-[10px] font-bold text-primary hover:underline uppercase tracking-tight"
          >
            Clone Previous
          </button>
        </div>
        <div className="text-xl font-black tracking-tight text-foreground flex items-center gap-2">
          {cycle}
          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-black uppercase">V2</span>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-3 space-y-6">
        {/* Region Filter Section */}
        <div className="space-y-3">
          <div className="px-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[10px] font-black text-muted-foreground uppercase tracking-widest">
              <Filter className="h-3 w-3" />
              Region Filter
            </div>
            {selectedRegionCodes.length > 0 && (
              <button 
                onClick={() => setRegions([])}
                className="text-[9px] font-bold text-primary hover:underline uppercase"
              >
                Clear
              </button>
            )}
          </div>
          <div className="space-y-1">
            <button
              onClick={() => toggleRegion("ALL")}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-md text-[12px] font-bold transition-all",
                isAllIndia ? "bg-white border border-primary/20 text-primary shadow-sm" : "text-muted-foreground hover:bg-white/50"
              )}
            >
              <div className="flex items-center gap-2">
                <Globe className="h-3.5 w-3.5" />
                All India (Master)
              </div>
              {isAllIndia && <Check className="h-3 w-3" />}
            </button>
            
            <div className="pt-1 pb-1">
              <div className="px-3 flex items-center justify-between mb-1">
                <div className="text-[9px] font-bold text-muted-foreground/60 uppercase tracking-tighter">Regional Overrides</div>
                <button
                  onClick={() => setAddRegionOpen(true)}
                  className="flex items-center gap-1 text-[9px] font-bold text-primary hover:underline uppercase tracking-tight"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              </div>
              <div className="max-h-48 overflow-auto space-y-0.5 pr-1 custom-scrollbar">
                {allRegions.filter((r) => !r.parentRegionCode).map((region) => {
                  const depots = allRegions.filter((d) => d.parentRegionCode === region.code);
                  return (
                    <div key={region.code}>
                      <button
                        onClick={() => toggleRegion(region.code)}
                        className={cn(
                          "w-full flex items-center justify-between px-3 py-1.5 rounded text-[11px] font-medium transition-all",
                          selectedRegionCodes.includes(region.code)
                            ? "bg-primary/5 text-primary"
                            : "text-muted-foreground hover:bg-white/50"
                        )}
                      >
                        <div className="flex flex-col items-start leading-tight">
                          <span>{region.name}</span>
                          <span className="text-[8px] opacity-60 uppercase">{region.zone}</span>
                        </div>
                        {selectedRegionCodes.includes(region.code) && <Check className="h-3 w-3" />}
                      </button>
                      {depots.map((d) => (
                        <button
                          key={d.code}
                          onClick={() => toggleRegion(d.code)}
                          className={cn(
                            "w-full flex items-center justify-between pl-6 pr-3 py-1 rounded text-[11px] font-medium transition-all",
                            selectedRegionCodes.includes(d.code)
                              ? "bg-primary/5 text-primary"
                              : "text-muted-foreground hover:bg-white/50"
                          )}
                        >
                          <div className="flex items-center gap-1.5 leading-tight">
                            <span className="text-[8px] opacity-50">└</span>
                            <span>{d.name}</span>
                            <span className="text-[8px] opacity-60 uppercase">Depot</span>
                          </div>
                          {selectedRegionCodes.includes(d.code) && <Check className="h-3 w-3" />}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="h-[1px] bg-border mx-2" />

        {/* Structure Section */}
        <div className="space-y-2">
          <div className="px-2 text-[10px] font-black text-muted-foreground uppercase tracking-widest">
            Scheme Structure
          </div>
          <nav className="flex flex-col gap-1">
            {groupOrder.map((group, idx) => {
              const items = BLOCKS.filter((b) => b.group === group);
              if (items.length === 0) return null;
              return (
                <div
                  key={group}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (overIndex !== idx) setOverIndex(idx);
                  }}
                  onDragLeave={() => setOverIndex((cur) => (cur === idx ? null : cur))}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== idx) moveGroup(dragIndex, idx);
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  className={cn(
                    "mb-2 rounded-md transition-all",
                    dragIndex === idx && "opacity-50",
                    overIndex === idx && dragIndex !== null && dragIndex !== idx && "ring-2 ring-primary/40 bg-primary/5"
                  )}
                >
                  <div className="px-2 pt-2 pb-1 flex items-center gap-1.5 text-[9px] font-black text-muted-foreground/70 uppercase tracking-widest cursor-grab active:cursor-grabbing">
                    <GripVertical className="h-3 w-3 opacity-60" />
                    {group}
                  </div>
                  <div className="flex flex-col gap-1">
                    {items.map((b) => {
                      const isSlabs = b.kind === "value_slabs";
                      const isInbill = b.kind === "inbill";
                      let blockChanges = 0;
                      let blockRows = 0;
                      let rowLabel = "products";
                      if (isInbill) {
                        blockChanges = changes.filter((c) => c.blockId === b.id).length;
                        blockRows = rows.filter((r) => r.blockId === b.id).length;
                        rowLabel = "products";
                      } else if (isSlabs) {
                        blockChanges = slabChanges;
                        blockRows = slabCount;
                        rowLabel = "slabs";
                      } else if (b.kind === "early_bird") {
                        blockChanges = extra.changes.early_bird ?? 0;
                        blockRows = extra.earlyBird.blocks.length;
                        rowLabel = "date ranges";
                      } else if (b.kind === "premium") {
                        blockChanges = extra.changes.premium ?? 0;
                        blockRows = extra.premium.slabs.length;
                        rowLabel = "slabs";
                      } else if (b.kind === "luxury") {
                        blockChanges = extra.changes.luxury ?? 0;
                        blockRows = extra.luxury.slabs.length;
                        rowLabel = "slabs";
                      } else if (b.kind === "seasonal") {
                        blockChanges = extra.changes.seasonal ?? 0;
                        blockRows = extra.seasonal.tiers.length;
                        rowLabel = "gifts";
                      } else if (b.kind === "volume_slabs") {
                        blockChanges = extra.changes.volume_slabs ?? 0;
                        blockRows = extra.volume.components.length;
                        rowLabel = "components";
                      } else if (b.kind === "images") {
                        blockChanges = 0;
                        blockRows = schemeImages.length;
                        rowLabel = "images";
                      }
                      const active = activeBlockId === b.id;
                      return (
                        <button
                          key={b.id}
                          onClick={() => b.active && setBlock(b.id)}
                          disabled={!b.active}
                          className={cn(
                            "group flex flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition-all border",
                            active
                              ? "bg-white border-primary/20 shadow-sm"
                              : b.active
                                ? "text-muted-foreground hover:bg-white/50 border-transparent hover:border-border"
                                : "text-muted-foreground/50 border-transparent cursor-not-allowed"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 min-w-0">
                              {b.active ? (
                                <FileText className={cn("h-3.5 w-3.5 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
                              ) : (
                                <Lock className="h-3 w-3 shrink-0 opacity-50" />
                              )}
                              <span className={cn("text-[12px] font-bold leading-none truncate", active ? "text-foreground" : "")}>
                                {b.label}
                              </span>
                            </div>
                            {blockChanges > 0 && (
                              <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-[10px] font-medium opacity-60">
                              {b.active ? `${blockRows} ${rowLabel}` : "Coming next round"}
                            </span>
                            {blockChanges > 0 && (
                              <span className="text-[9px] font-black text-primary uppercase tracking-tighter">
                                {blockChanges} Changes
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

      </div>

      <div className="p-4 mt-auto border-t border-border bg-white">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-[10px]">
            AS
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[12px] font-bold">Aarav Sharma</span>
            <span className="text-[10px] text-muted-foreground font-semibold">National Head</span>
          </div>
        </div>
        <div className="p-2 rounded-lg bg-primary/5 border border-primary/10">
          <div className="text-[11px] font-bold text-primary uppercase tracking-widest mb-1">Status</div>
          <div className="text-[12px] font-bold text-foreground">Awaiting Review</div>
        </div>
      </div>
      <AddRegionModal open={addRegionOpen} onOpenChange={setAddRegionOpen} />
    </aside>
  );
}
