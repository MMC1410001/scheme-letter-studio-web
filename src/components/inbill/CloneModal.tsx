import { useMemo } from "react";
import { useScheme } from "@/lib/inbill-store";
import { X, Copy, ArrowRight } from "lucide-react";

export function CloneModal() {
  const { cloningLetterId, letters, setCloningLetter, cloneLetter } = useScheme();
  const sourceLetter = letters.find((l) => l.id === cloningLetterId);
  const open = !!sourceLetter;

  const targetCycle = useMemo(() => {
    if (!sourceLetter) return "";
    const [month, year] = sourceLetter.cycle.split(" ");
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const nextMonthIdx = (months.indexOf(month) + 1) % 12;
    const nextYear = nextMonthIdx === 0 ? parseInt(year) + 1 : year;
    return `${months[nextMonthIdx]} ${nextYear}`;
  }, [sourceLetter]);

  if (!open || !sourceLetter) return null;

  const onConfirm = () => {
    cloneLetter(sourceLetter.id);
    setCloningLetter(null);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/40 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl bg-card rounded-2xl border border-border shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Copy className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground tracking-tight">Clone Scheme Cycle</h2>
              <p className="text-[11px] text-muted-foreground font-medium">Create a new month letter from {sourceLetter.cycle}</p>
            </div>
          </div>
          <button 
            onClick={() => setCloningLetter(null)}
            className="p-1.5 hover:bg-muted rounded-md transition-colors"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        {/* Body */}
        <div className="p-8 space-y-8">
          <div className="flex items-center justify-center gap-4">
             <div className="px-4 py-2 rounded-xl bg-muted border border-border text-[13px] font-bold text-muted-foreground">
               {sourceLetter.cycle}
             </div>
             <ArrowRight className="h-4 w-4 text-muted-foreground" />
             <div className="px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 text-[13px] font-black text-primary">
               {targetCycle}
             </div>
          </div>

          <div className="space-y-3 text-center">
            <div className="text-center">
              <h3 className="text-lg font-bold text-foreground">Clone with flexible in-bill columns</h3>
              <p className="text-sm text-muted-foreground">The new cycle starts with one editable column per row. Add more columns and date ranges where needed.</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border bg-muted/10 flex items-center justify-end gap-3">
          <button 
            onClick={() => setCloningLetter(null)}
            className="px-4 py-2 text-sm font-bold text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={onConfirm}
            className="px-6 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            Clone & Configure Cycle
          </button>
        </div>
      </div>
    </div>
  );
}
