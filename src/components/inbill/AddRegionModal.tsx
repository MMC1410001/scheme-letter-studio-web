import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useScheme } from "@/lib/inbill-store";
import { REGIONS } from "@/lib/inbill-data";
import { cn } from "@/lib/utils";

const ZONES = Array.from(new Set(REGIONS.map((r) => r.zone)));

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddRegionModal({ open, onOpenChange }: Props) {
  const addRegion = useScheme((s) => s.addRegion);
  const addDepot = useScheme((s) => s.addDepot);
  const customRegions = useScheme((s) => s.customRegions);
  const [kind, setKind] = useState<"region" | "depot">("region");
  const [name, setName] = useState("");
  const [zone, setZone] = useState<string | null>(null);
  const [parent, setParent] = useState<string | null>(null);

  // Only top-level regions (not depots themselves) are valid parents.
  const parentCandidates = [...REGIONS, ...customRegions].filter((r) => !r.parentRegionCode);

  const reset = () => {
    setName("");
    setZone(null);
    setParent(null);
    setKind("region");
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    if (kind === "region") {
      if (!zone) return;
      addRegion(name.trim(), zone);
    } else {
      if (!parent) return;
      addDepot(name.trim(), parent);
    }
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-black uppercase tracking-tight">
            Add {kind === "region" ? "Region" : "Depot"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              Type
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {(["region", "depot"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5 rounded-md border text-[11px] font-bold uppercase tracking-tight transition-all",
                    kind === k
                      ? "bg-primary/10 border-primary text-primary"
                      : "border-border hover:bg-muted text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "h-3 w-3 rounded-full border-2 flex items-center justify-center",
                      kind === k ? "border-primary" : "border-muted-foreground/40"
                    )}
                  >
                    {kind === k && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                  </span>
                  {k}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              {kind === "region" ? "Region Name" : "Depot Name"}
            </Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={kind === "region" ? "e.g. Goa" : "e.g. Patna Depot"}
              className="text-sm"
            />
          </div>
          {kind === "region" ? (
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              Zone <span className="text-destructive">*</span>
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {ZONES.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZone(z)}
                  className={cn(
                    "px-3 py-2.5 rounded-md border text-[11px] font-bold uppercase tracking-tight transition-all text-left",
                    zone === z
                      ? "bg-primary/10 border-primary text-primary"
                      : "border-border hover:bg-muted text-foreground"
                  )}
                >
                  {z}
                </button>
              ))}
            </div>
            {zone && (
              <p className="text-[10px] text-muted-foreground pt-1">
                All data from {zone} will be copied to the new region.
              </p>
            )}
          </div>
          ) : (
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              Parent Region <span className="text-destructive">*</span>
            </Label>
            <div className="max-h-60 overflow-auto rounded-md border border-border divide-y divide-border">
              {parentCandidates.map((r) => (
                <button
                  key={r.code}
                  type="button"
                  onClick={() => setParent(r.code)}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold uppercase tracking-tight transition-all text-left",
                    parent === r.code
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted text-foreground"
                  )}
                >
                  <span>{r.name}</span>
                  <span className="text-[9px] opacity-60">{r.zone}</span>
                </button>
              ))}
            </div>
            {parent && (
              <p className="text-[10px] text-muted-foreground pt-1">
                Values will be derived from {parentCandidates.find((r) => r.code === parent)?.name}. You can override later.
              </p>
            )}
          </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!name.trim() || (kind === "region" ? !zone : !parent)}
          >
            Add {kind === "region" ? "Region" : "Depot"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}