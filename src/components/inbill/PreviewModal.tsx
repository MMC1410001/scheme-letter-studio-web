import { useScheme } from "@/lib/inbill-store";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { useExtraSchemes } from "@/lib/extra-schemes-store";
import { REGIONS } from "@/lib/inbill-data";
import { X, Download, Printer, Globe, Calendar } from "lucide-react";
import { useMemo } from "react";
import { useVersions, type TableId } from "@/lib/scheme-versions-store";

export function PreviewModal({ open, onClose }: { open: boolean, onClose: () => void }) {
  const { letters, activeLetterId, selectedRegionCodes, groupOrder } = useScheme();
  const slabs = useSlabs((s) => s.slabs);
  const extra = useExtraSchemes();
  const letter = letters.find(l => l.id === activeLetterId)!;
  
  const selectedRegion = useMemo(() => {
    if (selectedRegionCodes.length === 1) {
      return REGIONS.find(r => r.code === selectedRegionCodes[0]);
    }
    return null;
  }, [selectedRegionCodes]);

  if (!open) return null;

  const regionCode = selectedRegion?.code;
  const isIncluded = useVersions((s) => s.isIncluded);

  const blockToTable: Record<string, TableId> = {
    "01_emulsions": "inbill_emulsions",
    "02_enamels": "inbill_enamels",
    "03_waterproofing": "inbill_waterproofing",
  };

  const filterInbillRow = (blockId: string) => {
    if (!regionCode) return true;
    const t = blockToTable[blockId];
    if (!t) return true;
    return isIncluded(t, regionCode);
  };

  const renderSection = (group: string) => {
    switch (group) {
      case "In-Bill":
        return (
          <div key={group} className="space-y-4">
            <h3 className="font-bold text-[16px] underline decoration-primary/30 underline-offset-4">In-Bill Offer: (1st Mar to 31st Mar 2026)</h3>
            <p className="text-[14px] font-sans">Get In-bill benefit on <span className="font-bold underline">Emulsions, Exterior Textures and Designer finishes</span> as per the table below:</p>
            <table className="w-full border-collapse border border-black/20 text-[13px] font-sans">
              <thead className="bg-[#F3F3F3]">
                <tr>
                  <th className="border border-black/20 p-2.5 text-left w-1/4 uppercase tracking-wider text-[10px] font-black text-muted-foreground">Category</th>
                  <th className="border border-black/20 p-2.5 text-left uppercase tracking-wider text-[10px] font-black text-muted-foreground">Product(s)</th>
                  <th className="border border-black/20 p-2.5 text-center w-24 uppercase tracking-wider text-[10px] font-black text-muted-foreground">In-bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {letter.rows.filter((row) => filterInbillRow(row.blockId)).map((row) => {
                  const rd = regionCode ? row.regionData?.[regionCode] : null;
                  const val = rd?.p1_10 ?? row.p1_10 ?? "—";
                  return (
                    <tr key={row.id}>
                      <td className="border border-black/20 p-2.5 font-bold bg-[#FDFDFD]">{row.category}</td>
                      <td className="border border-black/20 p-2.5 text-[12px] leading-tight">
                        <span className="font-semibold text-muted-foreground">{row.subtype}:</span> {row.product}
                      </td>
                      <td className="border border-black/20 p-2.5 text-center font-black text-primary">{val}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );

      case "Value Slabs":
        return (
          <div key={group} className="space-y-3 font-sans">
            <h3 className="font-bold text-[16px] underline decoration-primary/30 underline-offset-4">Value Slabs (GSR → CN)</h3>
            <table className="w-full border-collapse border border-black/20 text-[13px]">
              <thead className="bg-[#F3F3F3]">
                <tr>
                  <th className="border border-black/20 p-2 text-left text-[10px] font-black uppercase text-muted-foreground">GSR Range</th>
                  <th className="border border-black/20 p-2 text-center w-32 text-[10px] font-black uppercase text-muted-foreground">CN %</th>
                </tr>
              </thead>
              <tbody>
                {slabs.map((s) => (
                  <tr key={s.id}>
                    <td className="border border-black/20 p-2">{s.gsrFrom.toLocaleString()} – {s.gsrTo ? s.gsrTo.toLocaleString() : "∞"}</td>
                    <td className="border border-black/20 p-2 text-center font-black text-primary">{s.value}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case "Early Bird":
        return (
          <div key={group} className="space-y-3 font-sans">
            <h3 className="font-bold text-[16px] underline decoration-primary/30 underline-offset-4">{extra.earlyBird.title}</h3>
            <p className="text-[13px]">{extra.earlyBird.intro}</p>
            {extra.earlyBird.blocks.map((b) => (
              <div key={b.id} className="space-y-1">
                <p className="text-[12px] font-bold">By {b.dateRange[1]}</p>
                <table className="w-full border-collapse border border-black/20 text-[12px]">
                  <thead className="bg-[#F3F3F3]">
                    <tr>
                      <th className="border border-black/20 p-1.5 text-left text-[10px] font-black uppercase text-muted-foreground">GSR Range</th>
                      <th className="border border-black/20 p-1.5 text-center w-24 text-[10px] font-black uppercase text-muted-foreground">Extra CN %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {b.slabs.map((s) => (
                      <tr key={s.id}>
                        <td className="border border-black/20 p-1.5">{Number(s.min).toLocaleString()} – {s.max ? Number(s.max).toLocaleString() : "∞"}</td>
                        <td className="border border-black/20 p-1.5 text-center font-black text-primary">{s.value}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        );

      case "Premium":
      case "Luxury": {
        const data = group === "Premium" ? extra.premium : extra.luxury;
        return (
          <div key={group} className="space-y-3 font-sans">
            <h3 className="font-bold text-[16px] underline decoration-primary/30 underline-offset-4">{data.title}</h3>
            <p className="text-[13px]">{data.intro}</p>
            <p className="text-[11px] text-muted-foreground">Applicable products: {data.products.join(", ")}</p>
            <table className="w-full border-collapse border border-black/20 text-[12px]">
              <thead className="bg-[#F3F3F3]">
                <tr>
                  <th className="border border-black/20 p-1.5 text-left text-[10px] font-black uppercase text-muted-foreground">Volume</th>
                  <th className="border border-black/20 p-1.5 text-center w-24 text-[10px] font-black uppercase text-muted-foreground">CN %</th>
                </tr>
              </thead>
              <tbody>
                {data.slabs.map((s) => (
                  <tr key={s.id}>
                    <td className="border border-black/20 p-1.5">{s.min} – {s.max ?? "∞"}</td>
                    <td className="border border-black/20 p-1.5 text-center font-black text-primary">{s.value}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case "Seasonal":
        return (
          <div key={group} className="space-y-3 font-sans">
            <h3 className="font-bold text-[16px] underline decoration-primary/30 underline-offset-4">{extra.seasonal.title}</h3>
            <p className="text-[13px]">{extra.seasonal.intro}</p>
            <table className="w-full border-collapse border border-black/20 text-[12px]">
              <thead className="bg-[#F3F3F3]">
                <tr>
                  <th className="border border-black/20 p-1.5 text-left text-[10px] font-black uppercase text-muted-foreground">Min GSR</th>
                  <th className="border border-black/20 p-1.5 text-left text-[10px] font-black uppercase text-muted-foreground">Gift</th>
                </tr>
              </thead>
              <tbody>
                {extra.seasonal.tiers.map((t) => (
                  <tr key={t.id}>
                    <td className="border border-black/20 p-1.5">₹{t.minGsr.toLocaleString()}</td>
                    <td className="border border-black/20 p-1.5 font-bold">{t.gift}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case "Volume Slabs":
        return (
          <div key={group} className="space-y-3 font-sans">
            <h3 className="font-bold text-[16px] underline decoration-primary/30 underline-offset-4">Volume Slabs</h3>
            {extra.volume.components.map((c) => (
              <div key={c.id} className="space-y-2">
                <p className="text-[12px] font-bold">{c.title}</p>
                {c.subsections.map((sub) => (
                  <div key={sub.id} className="space-y-1">
                    <p className="text-[11px] font-semibold text-muted-foreground">{sub.title}</p>
                    <table className="w-full border-collapse border border-black/20 text-[12px]">
                      <thead className="bg-[#F3F3F3]">
                        <tr>
                          <th className="border border-black/20 p-1.5 text-left text-[10px] font-black uppercase text-muted-foreground">{sub.unitLabel ?? "Volume"}</th>
                          <th className="border border-black/20 p-1.5 text-center w-24 text-[10px] font-black uppercase text-muted-foreground">Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sub.slabs.map((s) => (
                          <tr key={s.id}>
                            <td className="border border-black/20 p-1.5">{s.min} – {s.max ?? "∞"}</td>
                            <td className="border border-black/20 p-1.5 text-center font-black text-primary">{s.value}{sub.valueKind === "percent" ? "%" : ""}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/40 backdrop-blur-sm">
      <div className="bg-[#F3F4F6] w-full max-w-5xl h-full rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-300">
        
        {/* Modal Header */}
        <div className="h-14 bg-white border-b border-border flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-4">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Globe className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
               <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Previewing Letter</span>
               <h2 className="text-[14px] font-bold text-foreground leading-none">
                 {selectedRegion ? `${selectedRegion.name} (${selectedRegion.code})` : "National Master"} · {letter.cycle}
               </h2>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-4 py-1.5 rounded-lg border border-border text-[12px] font-bold hover:bg-muted transition-all">
              <Download className="h-4 w-4" /> Export
            </button>
            <button className="flex items-center gap-2 px-4 py-1.5 rounded-lg border border-border text-[12px] font-bold hover:bg-muted transition-all">
              <Printer className="h-4 w-4" /> Print
            </button>
            <div className="h-6 w-[1px] bg-border mx-2" />
            <button 
              onClick={onClose}
              className="p-2 hover:bg-muted rounded-full transition-all text-muted-foreground hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Document Canvas */}
        <div className="flex-1 overflow-auto p-12 flex justify-center bg-[#525659]">
          <div className="w-[800px] bg-white shadow-[0_0_50px_rgba(0,0,0,0.3)] p-[80px] min-h-[1100px] flex flex-col font-serif relative">
            
            {/* Letterhead */}
            <div className="flex justify-between items-start mb-8 font-sans">
               <div className="space-y-4">
                 <div className="flex items-center gap-3">
                    <div className="h-12 w-12 bg-primary rounded-full flex items-center justify-center text-white font-black text-xl italic">O</div>
                    <div className="flex flex-col">
                      <span className="text-2xl font-black tracking-tighter text-foreground leading-none">ACME <span className="text-primary">ACME</span></span>
                      <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-[0.3em]">Excellence in Paints</span>
                    </div>
                 </div>
                 <div className="flex flex-col pt-4">
                   <span className="text-[14px] font-bold text-foreground">For {selectedRegion?.name || "UP Central"} region.</span>
                 </div>
               </div>
               <div className="text-right">
                 <p className="text-[12px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Official Circular</p>
                 <p className="text-[14px] font-black tracking-tight">Letter No. IN1-280226-V01-08</p>
               </div>
            </div>

            {/* Salutation & Intro */}
            <div className="space-y-6 text-[#1A1A1A] leading-relaxed text-[15px] mb-8">
               <p className="font-bold">Dear Business Partner,</p>
               <p>As we near the close of the financial year, we would like to express our sincere gratitude for your continued partnership. In keeping with our promise of simplicity and maximum value, we are pleased to present the scheme offer for <span className="font-bold">March 2026</span>. Please take a moment to review the details in the scheme letter, and don't hesitate to reach out to our team for any further clarification.</p>
               
               <p className="font-bold text-lg">Happy selling!</p>
            </div>

            {/* Scheme Sections */}
            <div className="space-y-10 flex-1">
              {groupOrder.map((g) => renderSection(g))}
            </div>

            {/* Footer / Signature */}
            <div className="mt-12 pt-8 border-t border-black/10 space-y-8 font-sans">
               <div className="flex justify-between items-end">
                 <div className="space-y-6">
                    <p className="font-medium text-[14px]">Warm regards,</p>
                    <div className="space-y-0.5">
                      <p className="font-black text-xl tracking-tight text-foreground">Ashish Jajoo</p>
                      <p className="text-[11px] font-black text-muted-foreground uppercase tracking-widest">Sales Head, Acme Paints Paints</p>
                    </div>
                 </div>
                 <div className="text-right space-y-1 opacity-40">
                    <Globe className="h-10 w-10 text-primary ml-auto" />
                    <p className="text-[9px] font-black uppercase tracking-widest">Digital Authentication</p>
                 </div>
               </div>
               
               <div className="bg-[#F8F9FA] p-5 rounded-2xl border border-border">
                  <h4 className="text-[10px] font-black uppercase tracking-widest mb-3 text-foreground">Notes & Conditions</h4>
                  <ul className="text-[11px] space-y-1.5 text-muted-foreground list-disc pl-4 leading-snug">
                    <li>The scheme does not include Allwood Italian PU, Tinting machine Colorants, 5kg Acrylic putty, 4l SKUs of emulsions.</li>
                    <li>Gross Sales Revenue is calculated as Dealer Price minus In-bill.</li>
                    <li>Credit Note will not be posted in Dealer Account in case the account is in OD.</li>
                  </ul>
               </div>
            </div>

            {/* A4 Page Edge Shadow */}
            <div className="absolute top-0 right-0 h-full w-4 bg-gradient-to-l from-black/5 to-transparent pointer-events-none" />
          </div>
        </div>

        {/* Modal Footer / Context Switcher */}
        <div className="h-16 bg-white border-t border-border flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-6">
             <div className="flex flex-col">
               <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Selected Region</span>
               <div className="flex items-center gap-2">
                 <span className="h-2 w-2 rounded-full bg-success" />
                 <span className="text-[13px] font-bold">{selectedRegion?.name || "All India Master"}</span>
               </div>
             </div>
             <div className="h-8 w-[1px] bg-border" />
             <div className="flex flex-col">
               <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Scheme Cycle</span>
               <div className="flex items-center gap-2">
                 <Calendar className="h-3.5 w-3.5 text-primary" />
                 <span className="text-[13px] font-bold">{letter.cycle}</span>
               </div>
             </div>
          </div>
          
          <button 
            onClick={onClose}
            className="px-8 py-2.5 rounded-xl bg-primary text-white font-black text-[13px] shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
          >
            Finish Review
          </button>
        </div>
      </div>
    </div>
  );
}
