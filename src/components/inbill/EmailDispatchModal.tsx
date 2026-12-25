import { useScheme } from "@/lib/inbill-store";
import { BLOCKS, REGIONS } from "@/lib/inbill-data";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { useExtraSchemes } from "@/lib/extra-schemes-store";
import { cn } from "@/lib/utils";
import { X, Copy, RotateCcw, CheckCircle2, ChevronLeft, Info, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function EmailDispatchModal() {
  const { emailDispatchOpen, setEmailDispatchOpen, changes, letters, activeLetterId } = useScheme();
  const clearInbillChanges = useScheme((s) => s.clearAllChanges);
  const clearSlabChanges = useSlabs((s) => s.clearAllChanges);
  const clearExtraChanges = useExtraSchemes((s) => s.clearChanges);
  const letter = letters.find(l => l.id === activeLetterId)!;
  const [isApproved, setIsApproved] = useState(false);

  const handleDispatch = () => {
    clearInbillChanges();
    clearSlabChanges();
    clearExtraChanges();
    setEmailDispatchOpen(false);
    setIsApproved(false);
    toast.success("Scheme letter dispatched to all regions", {
      description: "Delta tracker has been reset for the next cycle.",
    });
  };

  if (!emailDispatchOpen) return null;

  // Format changes for the table
  const deltaRows = changes.map(change => {
    const row = letter.rows.find(r => r.id === change.rowId);
    const block = BLOCKS.find(b => b.id === change.blockId);
    
    // Determine region applicability
    let regionText = "All Regions";
    if (row && row.regionScope !== "ALL_28") {
      regionText = row.regionScope.join(", ");
    }

    return {
      region: regionText,
      block: block?.label || "General",
      product: row ? `${row.category} / ${row.product}` : "Unknown",
      change: `${change.oldValue}% → ${change.newValue}%`
    };
  });

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-6 overflow-auto">
      <div className="w-full max-w-6xl bg-[#F8F9FA] rounded-2xl border border-border shadow-2xl flex flex-col min-h-[85vh] max-h-[95vh] overflow-hidden">
        
        {/* Top Navigation Bar */}
        <div className="px-8 py-4 border-b border-border bg-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setEmailDispatchOpen(false)}
              className="p-2 hover:bg-muted rounded-full transition-colors text-muted-foreground hover:text-foreground flex items-center gap-2 text-sm font-bold"
            >
              <ChevronLeft className="h-5 w-5" /> Back to delta view
            </button>
            <div className="h-6 w-[1px] bg-border mx-2" />
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-black tracking-tight">{letter.cycle} — Email Draft</h1>
              <span className={cn(
                "px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest",
                isApproved ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
              )}>
                {isApproved ? "Approved" : "Pending approval"}
              </span>
            </div>
          </div>
          <button 
            onClick={() => setEmailDispatchOpen(false)}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-all"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Main Draft Area */}
          <div className="flex-1 overflow-auto p-8 space-y-6">
            
            {/* Info Message */}
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/10 flex gap-4">
              <div className="h-10 w-10 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Info className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-[13px] text-foreground font-medium">
                  The system has auto-generated this email from the <span className="font-bold">delta data</span>. Review, edit if needed, then copy it to send from your own email client. Once the approver confirms, click <span className="font-bold">Approve</span> to unlock PDF Export.
                </p>
              </div>
            </div>

            {/* Email Form */}
            <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
              <div className="p-6 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-muted-foreground uppercase tracking-widest px-1">To</label>
                  <input 
                    defaultValue="user@example.com"
                    className="w-full h-11 px-4 rounded-xl border border-border bg-[#F8F9FA] text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-muted-foreground uppercase tracking-widest px-1">Subject</label>
                  <input 
                    defaultValue={`Scheme Letter Changes — ${letter.cycle} · Approval Requested`}
                    className="w-full h-11 px-4 rounded-xl border border-border bg-[#F8F9FA] text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                </div>
                
                <div className="space-y-3 pt-4">
                  <div className="flex items-center justify-between px-1">
                    <label className="text-[11px] font-black text-muted-foreground uppercase tracking-widest">Email Body</label>
                    <button className="text-[11px] font-bold text-primary hover:underline uppercase">Edit body</button>
                  </div>
                  <div className="p-8 rounded-2xl border border-border bg-[#F8F9FA] min-h-[400px] text-sm text-foreground space-y-6 font-medium">
                    <p>Dear Sir / Ma'am,</p>
                    <p>Please find below the scheme changes for <span className="font-bold">{letter.cycle}</span>. Kindly review and confirm your approval at the earliest.</p>
                    
                    <table className="w-full border-collapse border border-border bg-white rounded-lg overflow-hidden shadow-sm">
                      <thead>
                        <tr className="bg-[#F8F9FA]">
                          <th className="border border-border p-3 text-[10px] font-black uppercase text-muted-foreground text-left">Region</th>
                          <th className="border border-border p-3 text-[10px] font-black uppercase text-muted-foreground text-left">Block</th>
                          <th className="border border-border p-3 text-[10px] font-black uppercase text-muted-foreground text-left">Product</th>
                          <th className="border border-border p-3 text-[10px] font-black uppercase text-muted-foreground text-left">Change</th>
                        </tr>
                      </thead>
                      <tbody>
                        {deltaRows.map((dr, idx) => (
                          <tr key={idx}>
                            <td className="border border-border p-3 text-[11px] font-bold text-foreground">{dr.region}</td>
                            <td className="border border-border p-3 text-[11px] text-muted-foreground">{dr.block}</td>
                            <td className="border border-border p-3 text-[11px] font-medium text-foreground">{dr.product}</td>
                            <td className="border border-border p-3 text-[11px] font-black text-primary">{dr.change}</td>
                          </tr>
                        ))}
                        {deltaRows.length === 0 && (
                          <tr>
                            <td colSpan={4} className="border border-border p-12 text-center text-muted-foreground italic">No changes recorded for this cycle yet.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>

                    <div className="space-y-1">
                      <p>Regards,</p>
                      <p className="font-bold">Aarav Sharma</p>
                      <p className="text-xs text-muted-foreground">National Head, Acme Paints</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sidebar Actions */}
          <aside className="w-80 shrink-0 border-l border-border bg-white p-8 space-y-8">
            <div className="space-y-4">
              <h3 className="text-[11px] font-black text-muted-foreground uppercase tracking-widest px-1">Actions</h3>
              <div className="space-y-2">
                <button className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border hover:bg-[#F8F9FA] transition-all text-sm font-bold text-foreground">
                  <div className="flex items-center gap-3">
                    <Copy className="h-4 w-4 text-muted-foreground" />
                    Copy to clipboard
                  </div>
                </button>
                <button className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border hover:bg-[#F8F9FA] transition-all text-sm font-bold text-foreground">
                  <div className="flex items-center gap-3">
                    <RotateCcw className="h-4 w-4 text-muted-foreground" />
                    Reset to auto-draft
                  </div>
                </button>
                <button 
                  onClick={() => setIsApproved(!isApproved)}
                  className={cn(
                    "w-full flex items-center justify-center gap-3 px-4 py-4 rounded-xl transition-all text-sm font-black shadow-lg",
                    isApproved 
                      ? "bg-muted text-muted-foreground cursor-not-allowed" 
                      : "bg-success text-white hover:opacity-90 shadow-success/20"
                  )}
                >
                  <CheckCircle2 className="h-5 w-5" />
                  {isApproved ? "Approved" : "Approve →"}
                </button>
                {!isApproved && (
                  <p className="text-[10px] text-muted-foreground text-center px-4 pt-2 font-medium">
                    Clicking Approve confirms sign-off has been received. This locks the cycle and unlocks PDF Export.
                  </p>
                )}
              </div>
            </div>

            <div className="h-[1px] bg-border" />

            <div className="space-y-4">
              <h3 className="text-[11px] font-black text-muted-foreground uppercase tracking-widest px-1">Approval history</h3>
              <div className="space-y-4">
                {isApproved ? (
                  <div className="flex gap-3">
                    <div className="h-8 w-8 rounded-full bg-success/10 flex items-center justify-center text-success">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[12px] font-bold">Approved by Aarav S.</p>
                      <p className="text-[10px] text-muted-foreground font-medium">Today at {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic px-1">No approval recorded yet for this cycle.</p>
                )}
              </div>
            </div>

            {isApproved && (
              <div className="pt-8">
                <button
                  onClick={handleDispatch}
                  className="w-full flex items-center justify-center gap-3 px-4 py-4 rounded-xl bg-primary text-white font-black shadow-lg shadow-primary/20 hover:opacity-90 transition-all text-sm"
                >
                  <Send className="h-5 w-5" />
                  Dispatch Scheme Letter
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
