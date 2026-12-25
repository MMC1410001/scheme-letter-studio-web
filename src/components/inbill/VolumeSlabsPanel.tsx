import { useState } from "react";
import {
  useExtraSchemes,
  multiSlabValue,
  type SubSection,
  type Slab,
} from "@/lib/extra-schemes-store";
import { useVolumeScoped } from "@/lib/scheme-version-overlay";
import { VersionBar } from "@/components/scheme/VersionBar";
import { useScheme as useInbill } from "@/lib/inbill-store";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { EditableNumber } from "@/components/scheme/EditableNumber";
import { EditableText, PanelHeader, ProductChips, SchemeSectionCard } from "./scheme-primitives";
import { Plus, Trash2, X, Save, Settings2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

const KIND_MENU: { kind: SubSection["valueKind"]; label: string; desc: string }[] = [
  { kind: "percent", label: "Blank — CN %", desc: "Single percent column" },
  { kind: "rupees_fixed", label: "Preset — CN ₹ (one time)", desc: "Fixed rupee value" },
  { kind: "rupees_per_bag", label: "Preset — CN ₹/bag (text)", desc: "Free text per bag" },
  { kind: "multi_percent", label: "Preset — CN % multi-column", desc: "Multiple SKU columns" },
];

export function VolumeSlabsPanel() {
  const selectedRegionCodes = useInbill((s) => s.selectedRegionCodes);
  const {
    volume,
    addComponent,
    deleteComponent,
    updateComponent,
    addSubSection,
    deleteSubSection,
    updateSubSection,
    addVolSlab,
    deleteVolSlab,
    updateVolSlab,
    setMultiSlabValue,
    setExtraValue,
    addMultiColumn,
    removeMultiColumn,
    addExtraColumn,
    removeExtraColumn,
  } = useVolumeScoped(selectedRegionCodes);

  const inbillChanges = useInbill((s) => s.changes.length);
  const clearInbillChanges = useInbill((s) => s.clearAllChanges);
  const slabChanges = useSlabs((s) => s.changes.length);
  const clearSlabChanges = useSlabs((s) => s.clearAllChanges);
  const extraChangesMap = useExtraSchemes((s) => s.changes);
  const clearExtraChanges = useExtraSchemes((s) => s.clearChanges);
  const extraChangeCount = Object.values(extraChangesMap).reduce((a, b) => a + b, 0);
  const totalChanges = inbillChanges + slabChanges + extraChangeCount;
  const handleSave = () => {
    if (totalChanges === 0) {
      toast.info("No changes to save");
      return;
    }
    toast.success(`Saved ${totalChanges} change${totalChanges === 1 ? "" : "s"} as draft`, {
      description: "Changes remain in the delta tracker until the scheme letter is dispatched to all regions.",
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      <VersionBar tableId="volume_slabs" defaultTitle="Volume Slabs — Master" />
      <PanelHeader super="Scheme" title="Volume Slabs" />
      <div className="flex-1 overflow-auto p-4 space-y-4 bg-muted/20">
        <div className="flex items-center justify-end">
          <button
            onClick={handleSave}
            disabled={totalChanges === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-success text-white text-[11px] font-bold hover:bg-success/90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Save className="h-3 w-3" /> Save changes
            {totalChanges > 0 && (
              <span className="ml-1 rounded-full bg-white/20 px-1.5 py-px text-[9px]">
                {totalChanges}
              </span>
            )}
          </button>
        </div>
        {volume.components.map((comp) => (
          <SchemeSectionCard
            key={comp.id}
            title={comp.title}
            onTitleChange={(title) => updateComponent(comp.id, { title })}
            toolbar={
              <div className="flex items-center gap-1">
                <AddSubSectionMenu onPick={(kind) => addSubSection(comp.id, kind)} />
                <button
                  onClick={() => deleteComponent(comp.id)}
                  className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                  title="Delete component"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            }
          >
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Products
              </label>
              <ProductChips
                selected={comp.products}
                onChange={(products) => updateComponent(comp.id, { products })}
              />
            </div>

            <div className="space-y-4">
              {comp.subsections.map((ss) => (
                <SubSectionEditor
                  key={ss.id}
                  componentId={comp.id}
                  ss={ss}
                  onUpdate={(patch) => updateSubSection(comp.id, ss.id, patch)}
                  onDelete={() => deleteSubSection(comp.id, ss.id)}
                  onAddSlab={() => addVolSlab(comp.id, ss.id)}
                  onDeleteSlab={(slabId) => deleteVolSlab(comp.id, ss.id, slabId)}
                  onUpdateSlab={(slabId, patch) => updateVolSlab(comp.id, ss.id, slabId, patch)}
                  onSetMulti={(slabId, col, v) => setMultiSlabValue(comp.id, ss.id, slabId, col, v)}
                  onSetExtra={(slabId, key, v) => setExtraValue(comp.id, ss.id, slabId, key, v)}
                  onAddCol={(name) => addMultiColumn(comp.id, ss.id, name)}
                  onRemoveCol={(name) => removeMultiColumn(comp.id, ss.id, name)}
                  onAddExtraCol={(label) => addExtraColumn(comp.id, ss.id, label)}
                  onRemoveExtraCol={(key) => removeExtraColumn(comp.id, ss.id, key)}
                />
              ))}
            </div>
          </SchemeSectionCard>
        ))}

        <button
          onClick={addComponent}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl border-2 border-dashed border-border text-[12px] font-bold text-muted-foreground hover:text-primary hover:border-primary transition-colors"
        >
          <Plus className="h-4 w-4" /> Add component
        </button>
      </div>
    </div>
  );
}

function AddSubSectionMenu({ onPick }: { onPick: (kind: SubSection["valueKind"]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 px-2 py-1.5 rounded border border-border text-[10px] font-bold hover:bg-muted"
      >
        <Plus className="h-3 w-3" /> Add table
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-1 w-64 bg-white border border-border rounded-lg shadow-lg overflow-hidden">
          {KIND_MENU.map((m) => (
            <button
              key={m.kind}
              onClick={() => {
                onPick(m.kind);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-muted"
            >
              <div className="text-[11px] font-bold">{m.label}</div>
              <div className="text-[9px] text-muted-foreground">{m.desc}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SubSectionEditor({
  componentId: _componentId,
  ss,
  onUpdate,
  onDelete,
  onAddSlab,
  onDeleteSlab,
  onUpdateSlab,
  onSetMulti,
  onSetExtra,
  onAddCol,
  onRemoveCol,
  onAddExtraCol,
  onRemoveExtraCol,
}: {
  componentId: string;
  ss: SubSection;
  onUpdate: (patch: Partial<SubSection>) => void;
  onDelete: () => void;
  onAddSlab: () => void;
  onDeleteSlab: (slabId: string) => void;
  onUpdateSlab: (slabId: string, patch: Partial<Slab>) => void;
  onSetMulti: (slabId: string, column: string, value: number) => void;
  onSetExtra: (slabId: string, key: string, value: string) => void;
  onAddCol: (name: string) => void;
  onRemoveCol: (name: string) => void;
  onAddExtraCol: (label: string) => void;
  onRemoveExtraCol: (key: string) => void;
}) {
  const componentId = _componentId;

  return (
    <div className="rounded-lg border border-border bg-muted/10 p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <EditableText
            value={ss.title}
            onCommit={(title) => onUpdate({ title })}
            className="text-[12px] font-black text-foreground w-full"
          />
          <EditableText
            value={ss.footnote ?? ""}
            onCommit={(footnote) => onUpdate({ footnote })}
            placeholder="footnote (optional)…"
            className="text-[10px] text-muted-foreground italic w-full"
          />
        </div>
        <div className="flex items-center gap-1">
          <input
            value={ss.unitLabel ?? ""}
            onChange={(e) => onUpdate({ unitLabel: e.target.value })}
            className="w-20 bg-white border border-border rounded px-2 py-1 text-[10px] font-bold"
            placeholder="Vol(L)"
          />
          <button
            onClick={onDelete}
            className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="rounded-md border border-border overflow-x-auto bg-white">
        <table className="w-full text-[11px]">
          <thead className="bg-muted/40">
            <tr>
              <th className="text-left px-2 py-1.5 font-black uppercase tracking-tight text-[9px] text-muted-foreground">
                {ss.unitLabel || "Vol"}
              </th>
              {ss.extraColumns?.map((col) => (
                <th
                  key={col.key}
                  className="text-left px-2 py-1.5 font-black uppercase tracking-tight text-[9px] text-muted-foreground"
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    <button
                      onClick={() => onRemoveExtraCol(col.key)}
                      className="opacity-30 hover:opacity-100 hover:text-destructive"
                      title="Remove column"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                </th>
              ))}
              {ss.valueKind === "multi_percent" ? (
                <>
                  {(ss.valueColumns ?? []).map((c) => (
                    <th
                      key={c}
                      className="text-right px-2 py-1.5 font-black uppercase tracking-tight text-[9px] text-muted-foreground"
                    >
                      <span className="inline-flex items-center gap-1">
                        {c}
                        <button
                          onClick={() => onRemoveCol(c)}
                          className="opacity-30 hover:opacity-100 hover:text-destructive"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    </th>
                  ))}
                </>
              ) : (
                <th className="text-right px-2 py-1.5 font-black uppercase tracking-tight text-[9px] text-muted-foreground">
                  {ss.valueKind === "percent"
                    ? "CN %"
                    : ss.valueKind === "rupees_fixed"
                    ? "CN (₹)"
                    : "CN / bag"}
                </th>
              )}
              <th className="w-8" />
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {ss.slabs.map((slab) => (
              <tr key={slab.id} className="border-t border-border">
                <td className="px-1 py-0.5">
                  <div className="flex items-center gap-1">
                    <div className="w-16 h-7 border border-transparent hover:border-border rounded">
                      <EditableNumber
                        value={slab.min}
                        onCommit={(v) => onUpdateSlab(slab.id, { min: v ?? 0 })}
                        align="right"
                      />
                    </div>
                    <span className="text-muted-foreground">–</span>
                    <div className="w-16 h-7 border border-transparent hover:border-border rounded">
                      <EditableNumber
                        value={slab.max}
                        allowNull
                        onCommit={(v) => onUpdateSlab(slab.id, { max: v })}
                        align="right"
                      />
                    </div>
                  </div>
                </td>
                {ss.extraColumns?.map((col) => (
                  <td key={col.key} className="px-1 py-0.5">
                    <input
                      value={ss.extraValues?.[slab.id]?.[col.key] ?? ""}
                      onChange={(e) => onSetExtra(slab.id, col.key, e.target.value)}
                      className="w-20 bg-transparent border border-transparent hover:border-border focus:border-primary rounded px-1 py-1 text-[11px]"
                    />
                  </td>
                ))}
                {ss.valueKind === "multi_percent" ? (
                  <>
                    {(ss.valueColumns ?? []).map((c) => (
                      <td key={c} className="px-1 py-0.5">
                        <div className="w-14 ml-auto h-7 border border-transparent hover:border-border rounded">
                          <EditableNumber
                            value={multiSlabValue(ss, slab.id, c)}
                            onCommit={(v) => onSetMulti(slab.id, c, v ?? 0)}
                            suffix="%"
                          />
                        </div>
                      </td>
                    ))}
                    <td />
                  </>
                ) : ss.valueKind === "rupees_per_bag" ? (
                  <td className="px-1 py-0.5">
                    <input
                      value={typeof slab.value === "string" ? slab.value : String(slab.value)}
                      onChange={(e) => onUpdateSlab(slab.id, { value: e.target.value })}
                      className="w-28 ml-auto block bg-transparent border border-transparent hover:border-border focus:border-primary rounded px-1 py-1 text-[11px] text-right"
                    />
                  </td>
                ) : (
                  <td className="px-1 py-0.5">
                    <div className="w-20 ml-auto h-7 border border-transparent hover:border-border rounded">
                      <EditableNumber
                        value={typeof slab.value === "number" ? slab.value : 0}
                        onCommit={(v) => onUpdateSlab(slab.id, { value: v ?? 0 })}
                        prefix={ss.valueKind === "rupees_fixed" ? "₹" : undefined}
                        suffix={ss.valueKind === "percent" ? "%" : undefined}
                      />
                    </div>
                  </td>
                )}
                <td className="px-1">
                  <button
                    onClick={() => onDeleteSlab(slab.id)}
                    className="opacity-30 hover:opacity-100 hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </td>
                <td className="px-1">
                  <Link
                    to="/inbill/volume/$componentId/$subId"
                    params={{ componentId, subId: ss.id }}
                    search={{ focus: slab.id }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-border text-[9px] font-bold text-muted-foreground hover:text-primary hover:border-primary"
                    title="Regional editor for this slab"
                  >
                    <Settings2 className="h-2.5 w-2.5" /> Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={onAddSlab}
          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-dashed border-border text-[10px] font-bold text-muted-foreground hover:text-primary hover:border-primary transition-colors"
        >
          <Plus className="h-3 w-3" /> Add slab
        </button>
        <AddColumnMenu
          valueKind={ss.valueKind}
          onAddBlank={onAddExtraCol}
          onAddPreset={onAddCol}
        />
      </div>
    </div>
  );
}

function AddColumnMenu({
  valueKind,
  onAddBlank,
  onAddPreset,
}: {
  valueKind: SubSection["valueKind"];
  onAddBlank: (label: string) => void;
  onAddPreset: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"blank" | "preset" | null>(null);
  const [name, setName] = useState("");

  const close = () => {
    setOpen(false);
    setMode(null);
    setName("");
  };

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (mode === "preset") onAddPreset(trimmed);
    else onAddBlank(trimmed);
    close();
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-dashed border-border text-[10px] font-bold text-muted-foreground hover:text-primary hover:border-primary transition-colors"
      >
        <Plus className="h-3 w-3" /> Add column
      </button>
      {open && (
        <div className="absolute left-0 z-30 mt-1 w-64 bg-white border border-border rounded-lg shadow-lg overflow-hidden p-2 space-y-1">
          {!mode ? (
            <>
              <button
                onClick={() => setMode("blank")}
                className="w-full text-left px-2 py-1.5 text-[11px] hover:bg-muted rounded"
              >
                <div className="font-bold">Blank text column</div>
                <div className="text-[9px] text-muted-foreground">Free-text values per slab</div>
              </button>
              {valueKind === "multi_percent" && (
                <button
                  onClick={() => setMode("preset")}
                  className="w-full text-left px-2 py-1.5 text-[11px] hover:bg-muted rounded"
                >
                  <div className="font-bold">Preset CN % column</div>
                  <div className="text-[9px] text-muted-foreground">Numeric percent per slab</div>
                </button>
              )}
              <button
                onClick={close}
                className="w-full text-left px-2 py-1 text-[10px] text-muted-foreground hover:bg-muted rounded"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <label className="block text-[9px] font-bold uppercase text-muted-foreground px-1">
                {mode === "preset" ? "Column name (e.g. PHP)" : "Column label"}
              </label>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submit();
                  if (e.key === "Escape") close();
                }}
                className="w-full bg-white border border-border rounded px-2 py-1 text-[11px]"
                placeholder={mode === "preset" ? "Column" : "e.g. Min. Nos. of Shades"}
              />
              <div className="flex items-center justify-end gap-1 pt-1">
                <button
                  onClick={close}
                  className="px-2 py-1 text-[10px] text-muted-foreground hover:bg-muted rounded"
                >
                  Cancel
                </button>
                <button
                  onClick={submit}
                  className="px-2 py-1 text-[10px] font-bold bg-primary text-primary-foreground rounded hover:bg-primary/90"
                >
                  Add
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}