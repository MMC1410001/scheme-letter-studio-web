import { useState, useEffect, useMemo } from "react";
import { useScheme } from "@/lib/inbill-store";
import { REGIONS, type InBillRow } from "@/lib/inbill-data";
import { cn } from "@/lib/utils";
import { X, Search, Check, AlertCircle, Save, Calendar, Table2, ChevronLeft, ArrowRight } from "lucide-react";

export function RegionalBreakdownModal() {
  const { breakdownRowId, letters, activeLetterId, openBreakdown, updateRow } = useScheme();
  const letter = letters.find(l => l.id === activeLetterId)!;
  const rows = letter.rows;
  const row = rows.find((r) => r.id === breakdownRowId) ?? null;
  const open = !!row;

  const [step, setStep] = useState<"SELECT" | "EDIT">("SELECT");
  const [localData, setLocalData] = useState<InBillRow["regionData"]>({});
  const [search, setSearch] = useState("");
  const [frequency, setFrequency] = useState<'SEGMENTED' | 'MONTHLY'>('SEGMENTED');

  useEffect(() => {
    if (row) {
      setLocalData(row.regionData || {});
      setSearch("");
      const freq = row.billingFrequency || 'SEGMENTED';
      setFrequency(freq);
      setStep(row.billingFrequency ? "EDIT" : "SELECT");
    }
  }, [row?.id]);

  // Esc to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") openBreakdown(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, openBreakdown]);

  const periods = useMemo(() => {
    if (frequency === 'SEGMENTED') {
      return [
        { id: "p1_10", label: "1–10th %" },
        { id: "p11_20", label: "11–20th %" },
        { id: "p21_30", label: "21–30th %" },
      ];
    }
    return [{ id: "p1_10", label: "Full Month %" }];
  }, [frequency]);

  const filteredRegions = useMemo(() => {
    return REGIONS.filter(
      (r) =>
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.code.toLowerCase().includes(search.toLowerCase())
    );
  }, [search]);

  if (!open || !row) return null;

  const updateVal = (code: string, field: string, value: number) => {
    setLocalData((prev) => ({
      ...prev,
      [code]: {
        ...(prev[code] || { p1_10: 0, p11_20: 0, p21_30: 0 }),
        [field]: value,
      } as any,
    }));
  };

  const onSave = () => {
    updateRow(
      row.id, 
      { 
        regionData: localData, 
        billingFrequency: frequency
      }, 
      "Updated regional breakdown"
    );
    openBreakdown(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl max-h-[90vh] bg-card rounded-lg border border-border shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-muted/30">
          <div className="flex items-center gap-3">
            {step === "EDIT" && (
              <button 
                onClick={() => setStep("SELECT")}
                className="p-1 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {step === "SELECT" ? "Setup Billing Structure" : "Regional Values"}
              </div>
              <div className="flex items-center gap-2">
                <div className="text-sm font-semibold text-foreground truncate max-w-xs">
                  {row.category} / {row.product}
                </div>
                {row.billingFrequency && (
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border",
                    row.billingFrequency === 'SEGMENTED' ? "bg-primary/10 text-primary border-primary/20" : "bg-success/10 text-success border-success/20"
                  )}>
                    {row.billingFrequency === 'SEGMENTED' ? "3 Periods" : "Full Month"}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={() => openBreakdown(null)}
            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === "SELECT" ? (
          /* Step 1: Selection Screen */
          <div className="flex-1 overflow-auto p-10 flex flex-col items-center justify-center space-y-8 bg-muted/5">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-foreground">Choose Billing Frequency</h2>
              <p className="text-muted-foreground max-w-md mx-auto">
                Select how the billing percentages should be structured for this month's letter.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 w-full max-w-3xl">
              <button
                onClick={() => {
                  setFrequency('SEGMENTED');
                  setStep("EDIT");
                }}
                className="group relative flex flex-col items-start p-6 bg-card border-2 border-border hover:border-primary hover:shadow-lg rounded-xl transition-all text-left"
              >
                <div className="h-12 w-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Table2 className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-1">3 Periods (10-day Split)</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Divide the month into three specific billing cycles: 1–10th, 11–20th, and 21–31st.
                </p>
                <div className="mt-auto flex items-center gap-2 text-primary font-semibold text-sm">
                  Continue to edit <ArrowRight className="h-4 w-4" />
                </div>
              </button>

              <button
                onClick={() => {
                  setFrequency('MONTHLY');
                  setStep("EDIT");
                }}
                className="group relative flex flex-col items-start p-6 bg-card border-2 border-border hover:border-primary hover:shadow-lg rounded-xl transition-all text-left"
              >
                <div className="h-12 w-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Calendar className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-1">Full Month Column</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Apply a single, consistent billing percentage for the entire duration of the month.
                </p>
                <div className="mt-auto flex items-center gap-2 text-primary font-semibold text-sm">
                  Continue to edit <ArrowRight className="h-4 w-4" />
                </div>
              </button>
            </div>

            <p className="text-[12px] text-muted-foreground">
              You can change this structure later, but it may affect existing regional values.
            </p>
          </div>
        ) : (
          /* Step 2: Table Edit Screen */
          <>
            {/* Toolbar */}
            <div className="px-5 py-3 border-b border-border flex items-center justify-between gap-4 bg-card">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search region by name or code..."
                  className="w-full rounded-md border border-input bg-background pl-9 pr-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="text-[12px] text-muted-foreground">
                  Mode: <span className="font-semibold text-foreground">{frequency === 'SEGMENTED' ? "Segmented" : "Full Month"}</span>
                </div>
                <div className="h-4 w-[1px] bg-border" />
                <button 
                  onClick={() => {
                     const first = localData[REGIONS[0].code] || { p1_10: 0, p11_20: 0, p21_30: 0 };
                     const next: any = {};
                     REGIONS.forEach(r => { next[r.code] = { ...first }; });
                     setLocalData(next);
                  }}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Apply first row to all
                </button>
              </div>
            </div>

            {/* Table Body */}
            <div className="flex-1 overflow-auto bg-white border-t border-border">
              <table className="excel-grid w-full">
                <thead>
                  <tr>
                    <th className="excel-header-cell w-10"></th>
                    <th className="excel-header-cell text-left px-4 min-w-[200px]">Region</th>
                    {periods.map((p, idx) => (
                      <th key={p.id} className="excel-header-cell w-32">
                        {String.fromCharCode(65 + idx)}
                      </th>
                    ))}
                  </tr>
                  <tr className="sticky top-6 z-20">
                    <th className="excel-header-cell w-10">#</th>
                    <th className="excel-header-cell text-left px-4">Region Details</th>
                    {periods.map(p => (
                      <th key={p.id} className="excel-header-cell px-4 py-2">{p.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredRegions.map((region, i) => {
                    const data = localData[region.code] || { p1_10: 0, p11_20: 0, p21_30: 0 };
                    return (
                      <tr key={region.code} className="hover:bg-primary/5 group">
                        <td className="excel-row-header tabular-nums">
                          {i + 1}
                        </td>
                        <td className="excel-cell px-4 py-2">
                          <div className="font-bold text-foreground leading-tight">{region.name}</div>
                          <div className="text-[10px] text-muted-foreground uppercase tracking-tight">{region.code} · {region.zone}</div>
                        </td>
                        {periods.map(p => (
                          <td key={p.id} className="excel-cell p-0">
                            <div className="relative h-full flex items-center">
                              <input
                                type="number"
                                value={(data as any)[p.id] || 0}
                                onChange={(e) => updateVal(region.code, p.id, Number(e.target.value))}
                                className="excel-input text-right pr-6 h-full min-h-[36px]"
                              />
                              <span className="absolute right-2 text-[10px] text-muted-foreground pointer-events-none">%</span>
                            </div>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  {filteredRegions.length === 0 && (
                    <tr>
                      <td className="excel-row-header">1</td>
                      <td colSpan={1 + periods.length} className="excel-cell px-4 py-12 text-center text-muted-foreground italic">
                        No regions found matching "{search}"
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border bg-card">
              <button
                onClick={() => openBreakdown(null)}
                className="rounded-md border border-border bg-background px-4 py-2 text-[13px] font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={onSave}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground px-4 py-2 text-[13px] font-medium hover:bg-primary/90 shadow-md shadow-primary/20"
              >
                <Save className="h-4 w-4" />
                Save Regional Values
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
