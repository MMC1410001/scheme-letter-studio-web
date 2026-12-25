import { createFileRoute, Link } from "@tanstack/react-router";
import { useScheme } from "@/lib/inbill-store";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { useExtraSchemes, diffEarlyBird, diffPremLux, diffSeasonal, diffVolume } from "@/lib/extra-schemes-store";
import { BLOCKS } from "@/lib/inbill-data";
import { cn } from "@/lib/utils";
import { Copy, RotateCcw, CheckCircle2, ChevronLeft, Info, Send, Mail } from "lucide-react";
import { useState, useMemo } from "react";

export const Route = createFileRoute("/inbill/email")({
  component: EmailDraftPage,
});

function EmailDraftPage() {
  const { changes, letters, activeLetterId } = useScheme();
  const slabChanges = useSlabs((s) => s.changes);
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
  const extraEntries = useMemo(
    () => [
      ...diffEarlyBird(baselineEarly, earlyBird),
      ...diffPremLux("premium", baselinePremium, premium),
      ...diffPremLux("luxury", baselineLuxury, luxury),
      ...diffSeasonal(baselineSeasonal, seasonal),
      ...diffVolume(baselineVolume, volume),
    ],
    [baselineEarly, earlyBird, baselinePremium, premium, baselineLuxury, luxury, baselineSeasonal, seasonal, baselineVolume, volume]
  );
  const letter = letters.find(l => l.id === activeLetterId)!;
  const [isApproved, setIsApproved] = useState(false);

  const formatVal = (v: any, oldValue?: any) => {
    if (v === null || v === undefined) return "None";
    
    // Detailed Region Data Comparison
    if (typeof v === "object" && !Array.isArray(v)) {
      if (v.p1_10 !== undefined) return `${v.p1_10}%`;

      const changes: string[] = [];
      const oldMap = oldValue || {};
      const newMap = v;

      Object.keys(newMap).forEach(code => {
        const oldReg = oldMap[code] || {};
        const newReg = newMap[code];
        if (JSON.stringify(oldReg) !== JSON.stringify(newReg)) {
          changes.push(`${code}: ${newReg.p1_10}%`);
        }
      });

      if (changes.length === 0) return "Default";
      return changes.join(", ");
    }
    
    return String(v);
  };

  const summary = {
    totalChanges: changes.length + slabChanges.length + extraEntries.length,
    regionsImpacted: new Set(changes.flatMap(c =>
      c.newValue && typeof c.newValue === 'object' ? Object.keys(c.newValue) : []
    )).size || "National"
  };

  const deltaRows = changes.map(change => {
    const row = letter.rows.find(r => r.id === change.rowId);
    const block = BLOCKS.find(b => b.id === change.blockId);
    const isImage = change.blockId === "70_images";
    return {
      product: isImage
        ? `Scheme Images / ${(change.newValue as any)?.name ?? (change.oldValue as any)?.name ?? "image"}`
        : row ? `${row.category} / ${row.product}` : (block?.label ?? "Unknown"),
      field: change.field,
      old: formatVal(change.oldValue),
      new: formatVal(change.newValue, change.oldValue)
    };
  });

  const slabRows = slabChanges.map(c => ({
    product: c.label,
    field: c.field + (c.regionCode ? ` · ${c.regionCode}` : ""),
    old: String(c.oldValue ?? "—"),
    new: String(c.newValue ?? "—"),
  }));

  const extraRows = extraEntries.map(e => ({
    product: `${e.scope}${e.path ? ` — ${e.path}` : ""}`,
    field: e.field,
    old: e.oldValue ?? "—",
    new: e.newValue ?? "—",
  }));

  const allRows = [...deltaRows, ...slabRows, ...extraRows];
  const totalDelta = allRows.length;

  const subjectText = totalDelta === 0
    ? `${letter.cycle} · No changes`
    : `${letter.cycle} · ${totalDelta} change${totalDelta === 1 ? "" : "s"}`;

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      {/* Header */}
      <header className="h-16 border-b border-border bg-white flex items-center justify-between px-8 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-4">
          <Link 
            to="/inbill/"
            className="p-2 hover:bg-muted rounded-full transition-colors text-muted-foreground hover:text-foreground flex items-center gap-2 text-sm font-bold"
          >
            <ChevronLeft className="h-5 w-5" /> Back to editor
          </Link>
          <div className="h-6 w-[1px] bg-border mx-2" />
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-black tracking-tight">{letter.cycle} — Email Dispatch</h1>
            <span className={cn(
              "px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border",
              isApproved ? "bg-success/10 text-success border-success/20" : "bg-warning/10 text-warning border-warning/20"
            )}>
              {isApproved ? "Approved" : "Pending approval"}
            </span>
          </div>
        </div>
      </header>

      {/* Content Area */}
      <div className="flex-1 max-w-7xl mx-auto w-full flex gap-8 p-8">
        
        {/* Main Draft Area */}
        <div className="flex-1 space-y-6">
          
          {/* Summary Row */}
          <div className="grid grid-cols-3 gap-6">
            {[
              { label: "Products Modified", value: summary.totalChanges, color: "text-primary" },
              { label: "Regions Impacted", value: summary.regionsImpacted, color: "text-success" },
              { label: "Approval Status", value: isApproved ? "Ready" : "Pending", color: isApproved ? "text-success" : "text-warning" }
            ].map(stat => (
              <div key={stat.label} className="bg-white p-5 rounded-3xl border border-border shadow-sm">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">{stat.label}</p>
                <p className={cn("text-2xl font-black", stat.color)}>{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Email Form */}
          <div className="bg-white rounded-3xl border border-border shadow-xl overflow-hidden">
            <div className="p-8 space-y-8">
              <div className="grid grid-cols-1 gap-4">
                <div className="flex items-center gap-4 py-2 border-b border-border/50">
                  <label className="w-20 text-[11px] font-black text-muted-foreground uppercase tracking-widest px-1">To</label>
                  <input 
                    defaultValue="user@example.com"
                    className="flex-1 bg-transparent text-sm font-bold outline-none"
                  />
                </div>
                <div className="flex items-center gap-4 py-2 border-b border-border/50">
                  <label className="w-20 text-[11px] font-black text-muted-foreground uppercase tracking-widest px-1">Subject</label>
                  <input 
                    key={subjectText}
                    defaultValue={subjectText}
                    className="flex-1 bg-transparent text-sm font-bold outline-none"
                  />
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <label className="text-[11px] font-black text-muted-foreground uppercase tracking-widest">Email Body</label>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                    <span className="text-[10px] font-bold text-primary uppercase">Auto-Drafted from Live Delta</span>
                  </div>
                </div>
                <div className="p-10 rounded-3xl border border-border bg-[#FDFDFD] min-h-[500px] text-[15px] text-foreground space-y-8 font-medium shadow-sm leading-relaxed">
                  <p>Dear Sir / Ma'am,</p>
                  <p>Please find below the detailed scheme overrides for <span className="font-bold text-primary">{letter.cycle}</span>. These changes have been validated against the national baseline.</p>
                  
                  <div className="overflow-hidden rounded-2xl border border-[#D1D1D1] bg-white shadow-sm">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="bg-[#F3F3F3] border-b border-[#D1D1D1]">
                          <th className="p-4 text-[10px] font-black uppercase text-[#666] text-left">Product / Category</th>
                          <th className="p-4 text-[10px] font-black uppercase text-[#666] text-left">Override Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D1D1D1]">
                        {allRows.map((dr, idx) => (
                          <tr key={idx} className="hover:bg-primary/5 transition-colors">
                            <td className="p-4 align-top w-1/3">
                              <div className="text-[13px] font-bold text-foreground">{dr.product}</div>
                              <div className="text-[10px] text-muted-foreground font-black uppercase tracking-tighter mt-1">{dr.field}</div>
                            </td>
                            <td className="p-4">
                               <div className="flex flex-col gap-2">
                                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                     <span className="px-1.5 py-0.5 rounded bg-muted border border-border">PREVIOUS</span>
                                     <span className="line-through">{dr.old}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-[13px] font-bold text-primary">
                                     <span className="px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20">NEW OVERRIDE</span>
                                     <span>{dr.new}</span>
                                  </div>
                               </div>
                            </td>
                          </tr>
                        ))}
                        {allRows.length === 0 && (
                          <tr>
                            <td colSpan={2} className="p-16 text-center text-muted-foreground italic text-sm">No changes recorded for this cycle yet.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="space-y-1 pt-6 border-t border-border/50">
                    <p className="text-sm">Regards,</p>
                    <p className="font-black text-xl text-foreground tracking-tight">Aarav Sharma</p>
                    <p className="text-[11px] text-muted-foreground font-black uppercase tracking-widest">National Head · Acme Paints Studio</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar Actions */}
        <aside className="w-80 shrink-0 space-y-6">
          <div className="bg-white rounded-3xl border border-border p-6 shadow-sm space-y-6">
            <h3 className="text-[11px] font-black text-muted-foreground uppercase tracking-widest px-1">Actions</h3>
            <div className="space-y-3">
              <button className="w-full flex items-center justify-between px-5 py-4 rounded-2xl border border-border hover:bg-[#F8F9FA] transition-all text-sm font-bold text-foreground group">
                <div className="flex items-center gap-3">
                  <Copy className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  Copy to clipboard
                </div>
              </button>
              <button className="w-full flex items-center justify-between px-5 py-4 rounded-2xl border border-border hover:bg-[#F8F9FA] transition-all text-sm font-bold text-foreground group">
                <div className="flex items-center gap-3">
                  <RotateCcw className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  Reset to auto-draft
                </div>
              </button>
              <button 
                onClick={() => setIsApproved(!isApproved)}
                className={cn(
                  "w-full flex items-center justify-center gap-3 px-4 py-5 rounded-2xl transition-all text-sm font-black shadow-lg",
                  isApproved 
                    ? "bg-muted text-muted-foreground cursor-not-allowed" 
                    : "bg-success text-white hover:opacity-90 shadow-success/30"
                )}
              >
                <CheckCircle2 className="h-5 w-5" />
                {isApproved ? "Approved" : "Approve →"}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-border p-6 shadow-sm space-y-6">
            <h3 className="text-[11px] font-black text-muted-foreground uppercase tracking-widest px-1">Approval history</h3>
            <div className="space-y-4">
              {isApproved ? (
                <div className="flex gap-4 p-3 rounded-2xl bg-success/5 border border-success/10">
                  <div className="h-10 w-10 rounded-full bg-success/10 flex items-center justify-center text-success shrink-0">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[13px] font-bold">Approved by Aarav S.</p>
                    <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-tighter">Today at {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-1 text-muted-foreground italic text-[13px]">
                   <Info className="h-4 w-4 opacity-50" />
                   No approval yet
                </div>
              )}
            </div>
          </div>

          {isApproved && (
            <button className="w-full flex items-center justify-center gap-3 px-4 py-6 rounded-3xl bg-primary text-white font-black shadow-2xl shadow-primary/30 hover:scale-[1.02] active:scale-[0.98] transition-all text-sm uppercase tracking-widest">
              <Send className="h-5 w-5" />
              Dispatch Scheme Letter
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
