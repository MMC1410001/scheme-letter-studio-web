import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { useScheme } from "@/lib/inbill-store";
import {
  getInBillPeriods,
  type InBillPeriod,
  type InBillRow,
} from "@/lib/inbill-data";
import { useAllInbillRegions } from "@/lib/all-regions";
import { RegionMultiSelect } from "@/components/scheme/RegionMultiSelect";
import { 
  Save, 
  ChevronLeft, 
  Search, 
  Plus,
  Globe,
  LayoutGrid
} from "lucide-react";

export const Route = createFileRoute("/inbill/values/$rowId")({
  component: RegionalValuesPage,
});

function RegionalValuesPage() {
  const { rowId } = Route.useParams() as { rowId: string };
  const navigate = useNavigate();
  const { letters, activeLetterId, updateRow } = useScheme();
  const REGIONS = useAllInbillRegions();
  const letter = letters.find(l => l.id === activeLetterId)!;
  const row = letter.rows.find((r) => r.id === rowId);

  const [localData, setLocalData] = useState<InBillRow["regionData"]>({});
  const [search, setSearch] = useState("");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [periods, setPeriods] = useState<InBillPeriod[]>([]);

  useEffect(() => {
    if (row) {
      setLocalData(row.regionData || {});
      setPeriods(getInBillPeriods(row));
    }
  }, [row?.id]);

  const filteredRegions = useMemo(() => {
    const sel = new Set(selectedCodes);
    return REGIONS.filter((r) => {
      if (sel.size > 0 && !sel.has(r.code)) return false;
      if (!search) return true;
      const t = search.toLowerCase();
      return (
        r.name.toLowerCase().includes(t) ||
        r.code.toLowerCase().includes(t) ||
        r.zone.toLowerCase().includes(t)
      );
    });
  }, [search, selectedCodes, REGIONS]);

  if (!row) return null;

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
    updateRow(row.id, { regionData: localData, inbillPeriods: periods });
    navigate({ to: "/inbill/" });
  };

  return (
    <div className="h-screen bg-[#F3F3F3] flex flex-col font-sans select-none overflow-hidden">
      
      {/* Clean Header */}
      <header className="h-14 bg-white border-b border-[#D1D1D1] flex items-center justify-between px-6 shrink-0 z-50">
        <div className="flex items-center gap-6">
          <Link to="/inbill/" className="p-2 hover:bg-[#F3F3F3] rounded-full text-[#333] transition-colors">
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">Billing Overrides</span>
            <h1 className="text-[15px] font-bold text-foreground leading-none">{row.category} / {row.product}</h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() =>
              setPeriods((cur) => [
                ...cur,
                {
                  id: `pc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
                  label: `Column ${cur.length + 1}`,
                  dateRange: ["2026-04-01", "2026-04-30"],
                },
              ])
            }
            className="flex items-center gap-2 px-3 py-2 border border-[#D1D1D1] rounded-lg text-[12px] font-bold text-primary hover:bg-primary/5"
          >
            <Plus className="h-3.5 w-3.5" /> Add column
          </button>
          
          <div className="h-8 w-[1px] bg-[#D1D1D1]" />

          <button 
            onClick={onSave}
            className="flex items-center gap-2 px-5 py-2 bg-primary text-white rounded-lg text-[13px] font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
          >
            <Save className="h-4 w-4" /> Save & Commit
          </button>
        </div>
      </header>

      {/* Search & Formula Bar */}
      <div className="bg-white border-b border-[#D1D1D1] flex items-center shrink-0">
        <div className="px-3 py-2 border-r border-[#D1D1D1] flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
            Scope
          </span>
          <RegionMultiSelect selected={selectedCodes} onChange={setSelectedCodes} />
        </div>
        <div className="w-64 border-r border-[#D1D1D1] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search within scope..."
            className="w-full h-10 pl-10 pr-4 bg-transparent text-[13px] focus:outline-none"
          />
        </div>
        <div className="flex-1 flex items-center px-4 gap-3">
          <span className="italic font-serif text-[14px] text-[#666] font-bold">fx</span>
          <div className="h-4 w-[1px] bg-[#D1D1D1]" />
          <div className="text-[13px] text-[#333] font-medium truncate">
            {row.category} — Managing {periods.length} in-bill column{periods.length === 1 ? "" : "s"}
          </div>
        </div>
      </div>

      {/* Grid Workspace */}
      <div className="flex-1 overflow-auto bg-[#F3F3F3]">
        <table className="excel-grid w-full">
          <thead>
            {/* Excel Column Labels (A, B, C...) */}
            <tr className="sticky top-0 z-50 h-6">
              <th className="excel-row-header !bg-[#E6E6E6] border-none"></th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-10"></th>
              <th className="excel-header-cell !bg-[#E6E6E6] min-w-[250px]">A</th>
              <th className="excel-header-cell !bg-[#E6E6E6] w-48">B</th>
              {periods.map((_p, idx) => (
                <th key={_p.id} className="excel-header-cell !bg-[#E6E6E6] w-48">{String.fromCharCode(67 + idx)}</th>
              ))}
            </tr>
            {/* Functional Headers */}
            <tr className="sticky top-[24px] z-50 h-7">
              <th className="excel-row-header !bg-[#E6E6E6]">#</th>
              <th className="excel-header-cell w-10">
                 <Globe className="h-3 w-3 mx-auto" />
              </th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">REGION NAME</th>
              <th className="excel-header-cell text-left px-3 text-[#333] font-bold">ZONE / CODE</th>
              {periods.map((p) => (
                <th key={p.id} className="excel-header-cell text-center text-[#333] font-bold min-w-48">
                  <div className="flex flex-col gap-1 p-1">
                    <input
                      value={p.label}
                      onChange={(e) => setPeriods((cur) => cur.map((x) => (x.id === p.id ? { ...x, label: e.target.value } : x)))}
                      className="w-full text-center bg-transparent text-[11px] font-bold focus:outline-none focus:bg-background"
                    />
                    <div className="grid grid-cols-2 gap-1">
                      <input
                        type="date"
                        value={p.dateRange[0]}
                        onChange={(e) => setPeriods((cur) => cur.map((x) => (x.id === p.id ? { ...x, dateRange: [e.target.value, x.dateRange[1]] } : x)))}
                        className="min-w-0 bg-background border border-border rounded px-1 py-0.5 text-[9px]"
                      />
                      <input
                        type="date"
                        value={p.dateRange[1]}
                        onChange={(e) => setPeriods((cur) => cur.map((x) => (x.id === p.id ? { ...x, dateRange: [x.dateRange[0], e.target.value] } : x)))}
                        className="min-w-0 bg-background border border-border rounded px-1 py-0.5 text-[9px]"
                      />
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRegions.map((region, i) => {
              const own = localData[region.code];
              const inherited = region.parentRegionCode ? localData[region.parentRegionCode] : undefined;
              const data = own || inherited || { p1_10: 0, p11_20: 0, p21_30: 0 };
              const isInherited = !own && !!inherited;
              return (
                <tr key={region.code} className="hover:bg-[#EBF1DE] transition-colors group">
                  <td className="excel-row-header tabular-nums sticky left-0 z-40 !border-r-[#D1D1D1]">
                    {i + 1}
                  </td>
                  <td className="excel-cell text-center">
                    <LayoutGrid className="h-3 w-3 text-muted-foreground/30 mx-auto" />
                  </td>
                  <td className="excel-cell px-3 font-semibold text-[#333]">
                    {region.name}
                    {isInherited && (
                      <span className="ml-2 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                        inherited
                      </span>
                    )}
                  </td>
                  <td className="excel-cell px-3 text-[#666] text-[11px]">
                    {region.zone} / {region.code}
                  </td>
                  {periods.map(p => (
                    <td key={p.id} className="excel-cell p-0 focus-within:z-40 focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset">
                      <div className="relative h-full flex items-center">
                        <input
                          type="number"
                          value={(data as any)[p.id] || 0}
                          onChange={(e) => updateVal(region.code, p.id, Number(e.target.value))}
                          className="excel-input text-right pr-6 h-full font-semibold tabular-nums"
                        />
                        <span className="absolute right-2 text-[9px] text-[#999] pointer-events-none">%</span>
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Excel Status Bar */}
      <footer className="h-6 bg-primary border-t border-[#D1D1D1] flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-4 text-white text-[10px] font-medium">
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
            Ready
          </div>
          <div className="h-3 w-[1px] bg-white/20" />
          <span>Average: 4.2%</span>
          <span>Count: {filteredRegions.length}</span>
        </div>
        <div className="flex items-center gap-4 text-white text-[10px]">
          <span className="opacity-80">100%</span>
          <div className="w-20 h-1 bg-white/20 rounded-full overflow-hidden">
             <div className="w-3/4 h-full bg-white" />
          </div>
        </div>
      </footer>
    </div>
  );
}
