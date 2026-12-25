import { useEffect, useMemo, useRef, useState } from "react";
import { useScheme } from "@/lib/inbill-store";
import { useAllInbillRegions } from "@/lib/all-regions";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { ImagePlus, X, Check, ChevronDown, Search, Image as ImageIcon, Save } from "lucide-react";
import { toast } from "sonner";

function RegionPicker({ selected, onChange }: { selected: string[]; onChange: (codes: string[]) => void }) {
  const REGIONS = useAllInbillRegions();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const zones = useMemo(() => {
    const map = new Map<string, typeof REGIONS>();
    for (const r of REGIONS) {
      if (!map.has(r.zone)) map.set(r.zone, []);
      map.get(r.zone)!.push(r);
    }
    return Array.from(map.entries());
  }, [REGIONS]);

  const filteredZones = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return zones;
    return zones
      .map(([z, rs]) => {
        if (z.toLowerCase().includes(t)) return [z, rs] as const;
        const f = rs.filter((r) => r.name.toLowerCase().includes(t) || r.code.toLowerCase().includes(t));
        return [z, f] as const;
      })
      .filter(([, rs]) => rs.length > 0);
  }, [zones, q]);

  const set = new Set(selected);
  const zoneState = (regions: typeof REGIONS) => {
    const c = regions.filter((r) => set.has(r.code)).length;
    if (c === 0) return "none";
    if (c === regions.length) return "all";
    return "some";
  };
  const toggleRegion = (code: string) => {
    const next = new Set(set);
    if (next.has(code)) next.delete(code);
    else next.add(code);
    onChange(Array.from(next));
  };
  const toggleZone = (regions: typeof REGIONS) => {
    const state = zoneState(regions);
    const next = new Set(set);
    if (state === "all") regions.forEach((r) => next.delete(r.code));
    else regions.forEach((r) => next.add(r.code));
    onChange(Array.from(next));
  };

  const label =
    selected.length === 0
      ? "All India (Master)"
      : selected.length === 1
        ? REGIONS.find((r) => r.code === selected[0])?.name ?? selected[0]
        : `${selected.length} regions selected`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="h-9 min-w-[260px] inline-flex items-center justify-between gap-2 px-3 rounded-md border border-[#D1D1D1] bg-white text-[12px] font-bold text-[#333] hover:bg-[#F8F9FA]">
          <span className="flex items-center gap-2 truncate">
            <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", selected.length === 0 ? "bg-success" : "bg-primary")} />
            <span className="truncate">{label}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="p-0 w-[320px]" align="start">
        <div className="p-2 border-b border-border">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search zones or regions..."
              className="w-full h-8 pl-8 pr-7 text-[12px] bg-[#F3F3F3] rounded focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {q && (
              <button onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground">
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 px-1 text-[10px] font-bold text-muted-foreground">
            <span>{selected.length} selected</span>
            <div className="flex items-center gap-2">
              <button onClick={() => onChange(REGIONS.map((r) => r.code))} className="hover:text-primary">Select all</button>
              <span>·</span>
              <button onClick={() => onChange([])} className="hover:text-primary">Clear</button>
            </div>
          </div>
        </div>
        <div className="max-h-[360px] overflow-auto py-1">
          {filteredZones.map(([zone, regions]) => {
            const state = zoneState(regions);
            return (
              <div key={zone} className="mb-0.5">
                <button onClick={() => toggleZone(regions)} className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#333] hover:bg-[#F3F3F3]">
                  <span className={cn("h-3.5 w-3.5 rounded-sm border flex items-center justify-center shrink-0",
                    state === "all" && "bg-primary border-primary",
                    state === "some" && "bg-primary/40 border-primary",
                    state === "none" && "border-[#D1D1D1] bg-white")}>
                    {state === "all" && <Check className="h-2.5 w-2.5 text-white" />}
                    {state === "some" && <div className="h-1.5 w-1.5 bg-white rounded-[1px]" />}
                  </span>
                  <span className="flex-1 text-left">{zone}</span>
                  <span className="text-[9px] font-bold text-muted-foreground">
                    {regions.filter((r) => set.has(r.code)).length}/{regions.length}
                  </span>
                </button>
                {regions.map((r) => {
                  const checked = set.has(r.code);
                  return (
                    <button key={r.code} onClick={() => toggleRegion(r.code)} className="w-full flex items-center gap-2 pl-9 pr-3 py-1.5 text-[12px] hover:bg-[#F3F3F3] text-left">
                      <span className={cn("h-3.5 w-3.5 rounded-sm border flex items-center justify-center shrink-0",
                        checked ? "bg-primary border-primary" : "border-[#D1D1D1] bg-white")}>
                        {checked && <Check className="h-2.5 w-2.5 text-white" />}
                      </span>
                      <span className={cn("flex-1", checked && "font-bold")}>{r.name}</span>
                      <span className="text-[10px] font-bold text-muted-foreground">{r.code}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
          {filteredZones.length === 0 && (
            <div className="px-3 py-6 text-center text-[12px] text-muted-foreground italic">No matches</div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function ImagesPanel() {
  const { schemeImages, letters, activeLetterId, selectedRegionCodes, addSchemeImage, removeSchemeImage, setSchemeImageRegions } = useScheme();
  const REGIONS = useAllInbillRegions();
  const letter = letters.find((l) => l.id === activeLetterId)!;
  const fileRef = useRef<HTMLInputElement>(null);

  // Draft region selections per image — committed on Save Changes
  const [draft, setDraft] = useState<Record<string, string[]>>({});
  useEffect(() => {
    setDraft(Object.fromEntries(schemeImages.map((i) => [i.id, i.regionCodes])));
  }, [schemeImages]);

  const getSelected = (id: string, fallback: string[]) =>
    draft[id] ?? fallback;

  const dirty = schemeImages.some(
    (img) =>
      JSON.stringify([...(draft[img.id] ?? img.regionCodes)].sort()) !==
      JSON.stringify([...img.regionCodes].sort())
  );

  const onSave = () => {
    schemeImages.forEach((img) => {
      const next = draft[img.id] ?? img.regionCodes;
      setSchemeImageRegions(img.id, next);
    });
    toast.success("Image region assignments saved");
  };

  // Filter images by the sidebar's region filter.
  // No region selected (All India) → show images with no regions assigned.
  // A region is selected → show images that include that region code.
  const visibleImages = useMemo(() => {
    if (selectedRegionCodes.length === 0) {
      return schemeImages.filter((i) => i.regionCodes.length === 0);
    }
    return schemeImages.filter((i) =>
      selectedRegionCodes.some((c) => i.regionCodes.includes(c))
    );
  }, [schemeImages, selectedRegionCodes]);

  const activeRegionLabel =
    selectedRegionCodes.length === 0
      ? "All India (Master)"
      : REGIONS.find((r) => r.code === selectedRegionCodes[0])?.name ??
        selectedRegionCodes[0];

  const onPick = async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(file);
      });
      // New uploads default to whichever region the sidebar is filtered to.
      addSchemeImage({
        name: file.name,
        dataUrl,
        regionCodes: [...selectedRegionCodes],
      });
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <header className="px-6 py-4 border-b border-border bg-white flex items-center justify-between shrink-0">
        <div>
          <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Scheme Images</div>
          <h2 className="text-lg font-black tracking-tight">{letter.cycle} — Letter Images</h2>
          <div className="text-[11px] text-muted-foreground mt-0.5">
            Showing {visibleImages.length} of {schemeImages.length} for{" "}
            <span className="font-bold text-foreground">{activeRegionLabel}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onSave}
            disabled={!dirty}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-4 py-2 text-[12px] font-bold shadow-sm border",
              dirty
                ? "bg-success text-white border-success hover:opacity-90"
                : "bg-white text-muted-foreground border-border cursor-not-allowed"
            )}
          >
            <Save className="h-4 w-4" />
            {dirty ? "Save Changes" : "Saved"}
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-md bg-primary text-primary-foreground px-4 py-2 text-[12px] font-bold hover:bg-primary/90 shadow-sm"
          >
            <ImagePlus className="h-4 w-4" />
            Upload New
          </button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onPick(e.target.files)} />
      </header>

      <div className="flex-1 overflow-auto p-6">
        {visibleImages.length === 0 ? (
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full h-64 border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-2 text-muted-foreground hover:bg-white/50 hover:text-primary hover:border-primary/40 transition-all"
          >
            <ImageIcon className="h-8 w-8" />
            <span className="text-[13px] font-bold">
              {schemeImages.length === 0
                ? "No images uploaded yet"
                : `No images for ${activeRegionLabel}`}
            </span>
            <span className="text-[11px]">Click to upload images for this region</span>
          </button>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleImages.map((img) => (
              <div key={img.id} className="bg-white border border-border rounded-lg overflow-hidden flex flex-col">
                <div className="relative bg-[#F3F3F3] aspect-video flex items-center justify-center">
                  <img src={img.dataUrl} alt={img.name} className="max-h-full max-w-full object-contain" />
                  <button
                    onClick={() => removeSchemeImage(img.id)}
                    className="absolute top-2 right-2 h-7 w-7 rounded-full bg-white/90 border border-border flex items-center justify-center text-muted-foreground hover:text-destructive shadow-sm"
                    aria-label="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="p-3 space-y-2">
                  <div className="text-[12px] font-bold truncate" title={img.name}>{img.name}</div>
                  <div>
                    <div className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mb-1">
                      Applicable Regions
                    </div>
                    <RegionPicker
                      selected={getSelected(img.id, img.regionCodes)}
                      onChange={(codes) =>
                        setDraft((d) => ({ ...d, [img.id]: codes }))
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}