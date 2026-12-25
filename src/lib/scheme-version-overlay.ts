import { useVersions, type TableId } from "./scheme-versions-store";
import {
  useExtraSchemes,
  type SeasonalState,
  type GiftTier,
  type EarlyBirdState,
  type EarlyBirdBlock,
  type PremiumLuxState,
  type VolumeSlabsState,
  type Slab,
  type Component,
  type SubSection,
} from "./extra-schemes-store";

/**
 * useVersionOverlay — shared decision for whether a panel should render against
 * the active version's snapshot rather than the base store.
 *
 * Rule: a non-master version (regionCodes.length > 0) owns its own snapshot.
 *       Master version (regionCodes.length === 0) writes straight to base store.
 */
export function useVersionOverlay(tableId: TableId) {
  const active = useVersions(
    (s) =>
      (s.versionsByTable[tableId] ?? []).find((v) => v.id === s.activeByTable[tableId]) ??
      (s.versionsByTable[tableId] ?? [])[0] ??
      null,
  );
  const isMaster = !active || active.regionCodes.length === 0;
  const overlayApplies = !!active && !isMaster;
  return { active, isMaster, overlayApplies };
}

/**
 * Is the currently viewed region (or set of regions) inside the active version's
 * scope? Used to decide whether READS should show the version snapshot or fall
 * back to the master/base value. Writes are still routed by `scoped` (i.e. the
 * version is active) so edits stay attached to the version even if the user is
 * viewing an out-of-scope region.
 */
function regionInScope(active: { regionCodes: string[] } | null, currentRegionCodes: string[]) {
  if (!active || active.regionCodes.length === 0) return false;
  if (currentRegionCodes.length === 0) return false; // All India view → show base
  return currentRegionCodes.every((c) => active.regionCodes.includes(c));
}

function useSnapshot<T>(tableId: TableId): T | undefined {
  return useVersions((s) => {
    const v = (s.versionsByTable[tableId] ?? []).find((x) => x.id === s.activeByTable[tableId]);
    if (!v) return undefined;
    return (
      (v.pendingPatches?.__snapshot__ as T | undefined) ??
      (v.rowPatches?.__snapshot__ as T | undefined)
    );
  });
}

const nid = (p: string) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

// ---------------------------------------------------------------------------
// Seasonal
// ---------------------------------------------------------------------------
export function useSeasonalScoped(currentRegionCodes: string[] = []) {
  const tableId: TableId = "seasonal";
  const overlay = useVersionOverlay(tableId);
  const base = useExtraSchemes((s) => s.seasonal);
  const setSeasonalBase = useExtraSchemes((s) => s.setSeasonal);
  const updateGiftTierBase = useExtraSchemes((s) => s.updateGiftTier);
  const addGiftTierBase = useExtraSchemes((s) => s.addGiftTier);
  const deleteGiftTierBase = useExtraSchemes((s) => s.deleteGiftTier);
  const snapshot = useSnapshot<SeasonalState>(tableId);
  const stagePatchRow = useVersions((s) => s.stagePatchRow);

  const inScope = regionInScope(overlay.active, currentRegionCodes);
  // Only "scoped" (version-routed) when the active version owns the viewed region.
  // Out-of-scope views read AND write to base, so the version is invisible there.
  const scoped = overlay.overlayApplies && !overlay.isMaster && inScope;
  const seasonal: SeasonalState = scoped ? snapshot ?? base : base;

  const writeSnap = (next: SeasonalState) =>
    stagePatchRow(tableId, "__snapshot__", next as unknown as Record<string, unknown>);

  return {
    ...overlay,
    scoped,
    seasonal,
    setSeasonal: (patch: Partial<SeasonalState>) => {
      if (scoped) writeSnap({ ...seasonal, ...patch });
      else setSeasonalBase(patch);
    },
    updateGiftTier: (id: string, patch: Partial<GiftTier>) => {
      if (scoped)
        writeSnap({ ...seasonal, tiers: seasonal.tiers.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
      else updateGiftTierBase(id, patch);
    },
    addGiftTier: () => {
      if (scoped) {
        const tier: GiftTier = { id: nid("g"), minGsr: 0, gift: "New gift" };
        writeSnap({ ...seasonal, tiers: [...seasonal.tiers, tier] });
      } else addGiftTierBase();
    },
    deleteGiftTier: (id: string) => {
      if (scoped) writeSnap({ ...seasonal, tiers: seasonal.tiers.filter((t) => t.id !== id) });
      else deleteGiftTierBase(id);
    },
  };
}

// ---------------------------------------------------------------------------
// Early Bird
// ---------------------------------------------------------------------------
export function useEarlyBirdScoped(currentRegionCodes: string[] = []) {
  const tableId: TableId = "early_bird";
  const overlay = useVersionOverlay(tableId);
  const base = useExtraSchemes((s) => s.earlyBird);
  const setEarlyBase = useExtraSchemes((s) => s.setEarly);
  const addEarlyBlockBase = useExtraSchemes((s) => s.addEarlyBlock);
  const deleteEarlyBlockBase = useExtraSchemes((s) => s.deleteEarlyBlock);
  const updateEarlyBlockBase = useExtraSchemes((s) => s.updateEarlyBlock);
  const addEarlySlabBase = useExtraSchemes((s) => s.addEarlySlab);
  const updateEarlySlabBase = useExtraSchemes((s) => s.updateEarlySlab);
  const deleteEarlySlabBase = useExtraSchemes((s) => s.deleteEarlySlab);
  const snapshot = useSnapshot<EarlyBirdState>(tableId);
  const stagePatchRow = useVersions((s) => s.stagePatchRow);

  const inScope = regionInScope(overlay.active, currentRegionCodes);
  const scoped = overlay.overlayApplies && !overlay.isMaster && inScope;
  const earlyBird: EarlyBirdState = scoped ? snapshot ?? base : base;

  const writeSnap = (next: EarlyBirdState) =>
    stagePatchRow(tableId, "__snapshot__", next as unknown as Record<string, unknown>);

  const mapBlocks = (fn: (b: EarlyBirdBlock) => EarlyBirdBlock) =>
    writeSnap({ ...earlyBird, blocks: earlyBird.blocks.map(fn) });

  return {
    ...overlay,
    scoped,
    earlyBird,
    setEarly: (patch: Partial<EarlyBirdState>) => {
      if (scoped) writeSnap({ ...earlyBird, ...patch });
      else setEarlyBase(patch);
    },
    addEarlyBlock: () => {
      if (scoped) {
        const block: EarlyBirdBlock = {
          id: nid("eb"),
          dateRange: ["2026-03-01", "2026-03-10"],
          products: [],
          slabs: [{ id: nid("s"), min: 0, max: null, value: 0 }],
        };
        writeSnap({ ...earlyBird, blocks: [...earlyBird.blocks, block] });
      } else addEarlyBlockBase();
    },
    deleteEarlyBlock: (id: string) => {
      if (scoped) writeSnap({ ...earlyBird, blocks: earlyBird.blocks.filter((b) => b.id !== id) });
      else deleteEarlyBlockBase(id);
    },
    updateEarlyBlock: (id: string, patch: Partial<EarlyBirdBlock>) => {
      if (scoped) mapBlocks((b) => (b.id === id ? { ...b, ...patch } : b));
      else updateEarlyBlockBase(id, patch);
    },
    addEarlySlab: (blockId: string) => {
      if (scoped)
        mapBlocks((b) =>
          b.id !== blockId
            ? b
            : { ...b, slabs: [...b.slabs, { id: nid("s"), min: 0, max: null, value: 0 }] },
        );
      else addEarlySlabBase(blockId);
    },
    updateEarlySlab: (blockId: string, slabId: string, patch: Partial<Slab>) => {
      if (scoped)
        mapBlocks((b) =>
          b.id !== blockId
            ? b
            : { ...b, slabs: b.slabs.map((s) => (s.id === slabId ? { ...s, ...patch } : s)) },
        );
      else updateEarlySlabBase(blockId, slabId, patch);
    },
    deleteEarlySlab: (blockId: string, slabId: string) => {
      if (scoped)
        mapBlocks((b) => (b.id !== blockId ? b : { ...b, slabs: b.slabs.filter((s) => s.id !== slabId) }));
      else deleteEarlySlabBase(blockId, slabId);
    },
  };
}

// ---------------------------------------------------------------------------
// Premium / Luxury
// ---------------------------------------------------------------------------
export function usePremLuxScoped(kind: "premium" | "luxury", currentRegionCodes: string[] = []) {
  const tableId: TableId = kind;
  const overlay = useVersionOverlay(tableId);
  const base = useExtraSchemes((s) => (kind === "premium" ? s.premium : s.luxury));
  const setPremLuxBase = useExtraSchemes((s) => s.setPremLux);
  const updatePremLuxSlabBase = useExtraSchemes((s) => s.updatePremLuxSlab);
  const addPremLuxSlabBase = useExtraSchemes((s) => s.addPremLuxSlab);
  const deletePremLuxSlabBase = useExtraSchemes((s) => s.deletePremLuxSlab);
  const snapshot = useSnapshot<PremiumLuxState>(tableId);
  const stagePatchRow = useVersions((s) => s.stagePatchRow);

  const inScope = regionInScope(overlay.active, currentRegionCodes);
  const scoped = overlay.overlayApplies && !overlay.isMaster && inScope;
  const data: PremiumLuxState = scoped ? snapshot ?? base : base;

  const writeSnap = (next: PremiumLuxState) =>
    stagePatchRow(tableId, "__snapshot__", next as unknown as Record<string, unknown>);

  return {
    ...overlay,
    scoped,
    data,
    setPremLux: (patch: Partial<PremiumLuxState>) => {
      if (scoped) writeSnap({ ...data, ...patch });
      else setPremLuxBase(kind, patch);
    },
    updateSlab: (id: string, patch: Partial<Slab>) => {
      if (scoped) writeSnap({ ...data, slabs: data.slabs.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
      else updatePremLuxSlabBase(kind, id, patch);
    },
    addSlab: (columnIndex?: number) => {
      if (scoped) {
        const slab: Slab = { id: nid("s"), min: 0, max: null, value: 0, column: columnIndex ?? 0 };
        writeSnap({ ...data, slabs: [...data.slabs, slab] });
      } else addPremLuxSlabBase(kind, columnIndex);
    },
    deleteSlab: (id: string) => {
      if (scoped) writeSnap({ ...data, slabs: data.slabs.filter((s) => s.id !== id) });
      else deletePremLuxSlabBase(kind, id);
    },
  };
}

// ---------------------------------------------------------------------------
// Volume Slabs
// ---------------------------------------------------------------------------
export function useVolumeScoped(currentRegionCodes: string[] = []) {
  const tableId: TableId = "volume_slabs";
  const overlay = useVersionOverlay(tableId);
  const base = useExtraSchemes((s) => s.volume);
  const addComponentBase = useExtraSchemes((s) => s.addComponent);
  const deleteComponentBase = useExtraSchemes((s) => s.deleteComponent);
  const updateComponentBase = useExtraSchemes((s) => s.updateComponent);
  const addSubSectionBase = useExtraSchemes((s) => s.addSubSection);
  const deleteSubSectionBase = useExtraSchemes((s) => s.deleteSubSection);
  const updateSubSectionBase = useExtraSchemes((s) => s.updateSubSection);
  const addVolSlabBase = useExtraSchemes((s) => s.addVolSlab);
  const deleteVolSlabBase = useExtraSchemes((s) => s.deleteVolSlab);
  const updateVolSlabBase = useExtraSchemes((s) => s.updateVolSlab);
  const setMultiSlabValueBase = useExtraSchemes((s) => s.setMultiSlabValue);
  const setExtraValueBase = useExtraSchemes((s) => s.setExtraValue);
  const addMultiColumnBase = useExtraSchemes((s) => s.addMultiColumn);
  const removeMultiColumnBase = useExtraSchemes((s) => s.removeMultiColumn);
  const addExtraColumnBase = useExtraSchemes((s) => s.addExtraColumn);
  const removeExtraColumnBase = useExtraSchemes((s) => s.removeExtraColumn);
  const snapshot = useSnapshot<VolumeSlabsState>(tableId);
  const stagePatchRow = useVersions((s) => s.stagePatchRow);

  const inScope = regionInScope(overlay.active, currentRegionCodes);
  const scoped = overlay.overlayApplies && !overlay.isMaster && inScope;
  const volume: VolumeSlabsState = scoped ? snapshot ?? base : base;

  const writeSnap = (next: VolumeSlabsState) =>
    stagePatchRow(tableId, "__snapshot__", next as unknown as Record<string, unknown>);

  const mapComp = (fn: (c: Component) => Component) =>
    writeSnap({ ...volume, components: volume.components.map(fn) });
  const mapSub = (cid: string, fn: (sub: SubSection) => SubSection) =>
    mapComp((c) => (c.id !== cid ? c : { ...c, subsections: c.subsections.map(fn) }));

  return {
    ...overlay,
    scoped,
    volume,
    addComponent: () => {
      if (scoped) {
        const comp: Component = { id: nid("c"), title: "New component", products: [], subsections: [] };
        writeSnap({ ...volume, components: [...volume.components, comp] });
      } else addComponentBase();
    },
    deleteComponent: (id: string) => {
      if (scoped) writeSnap({ ...volume, components: volume.components.filter((c) => c.id !== id) });
      else deleteComponentBase(id);
    },
    updateComponent: (id: string, patch: Partial<Component>) => {
      if (scoped) mapComp((c) => (c.id === id ? { ...c, ...patch } : c));
      else updateComponentBase(id, patch);
    },
    addSubSection: (componentId: string, valueKind: SubSection["valueKind"]) => {
      if (scoped) {
        const sub: SubSection = {
          id: nid("ss"),
          title: "New section",
          valueKind,
          slabs: [{ id: nid("s"), min: 0, max: null, value: 0 }],
        };
        mapComp((c) => (c.id !== componentId ? c : { ...c, subsections: [...c.subsections, sub] }));
      } else addSubSectionBase(componentId, valueKind);
    },
    deleteSubSection: (componentId: string, subId: string) => {
      if (scoped)
        mapComp((c) =>
          c.id !== componentId
            ? c
            : { ...c, subsections: c.subsections.filter((ss) => ss.id !== subId) },
        );
      else deleteSubSectionBase(componentId, subId);
    },
    updateSubSection: (componentId: string, subId: string, patch: Partial<SubSection>) => {
      if (scoped) mapSub(componentId, (ss) => (ss.id === subId ? { ...ss, ...patch } : ss));
      else updateSubSectionBase(componentId, subId, patch);
    },
    addVolSlab: (componentId: string, subId: string) => {
      if (scoped)
        mapSub(componentId, (ss) =>
          ss.id !== subId
            ? ss
            : { ...ss, slabs: [...ss.slabs, { id: nid("s"), min: 0, max: null, value: 0 }] },
        );
      else addVolSlabBase(componentId, subId);
    },
    deleteVolSlab: (componentId: string, subId: string, slabId: string) => {
      if (scoped)
        mapSub(componentId, (ss) =>
          ss.id !== subId ? ss : { ...ss, slabs: ss.slabs.filter((s) => s.id !== slabId) },
        );
      else deleteVolSlabBase(componentId, subId, slabId);
    },
    updateVolSlab: (componentId: string, subId: string, slabId: string, patch: Partial<Slab>) => {
      if (scoped)
        mapSub(componentId, (ss) =>
          ss.id !== subId
            ? ss
            : { ...ss, slabs: ss.slabs.map((s) => (s.id === slabId ? { ...s, ...patch } : s)) },
        );
      else updateVolSlabBase(componentId, subId, slabId, patch);
    },
    setMultiSlabValue: (
      componentId: string,
      subId: string,
      slabId: string,
      column: string,
      value: number,
    ) => {
      if (scoped)
        mapSub(componentId, (ss) => {
          if (ss.id !== subId) return ss;
          const ms = ss.multiSlabs ?? {};
          const arr = ms[column] ?? ss.slabs.map((s) => ({ ...s }));
          const next = arr.map((s) => (s.id === slabId ? { ...s, value } : s));
          return { ...ss, multiSlabs: { ...ms, [column]: next } };
        });
      else setMultiSlabValueBase(componentId, subId, slabId, column, value);
    },
    setExtraValue: (componentId: string, subId: string, slabId: string, key: string, value: string) => {
      if (scoped)
        mapSub(componentId, (ss) => {
          if (ss.id !== subId) return ss;
          const ev = ss.extraValues ?? {};
          const row = { ...(ev[slabId] ?? {}), [key]: value };
          return { ...ss, extraValues: { ...ev, [slabId]: row } };
        });
      else setExtraValueBase(componentId, subId, slabId, key, value);
    },
    addMultiColumn: (componentId: string, subId: string, name: string) => {
      if (scoped)
        mapSub(componentId, (ss) =>
          ss.id !== subId ? ss : { ...ss, valueColumns: [...(ss.valueColumns ?? []), name] },
        );
      else addMultiColumnBase(componentId, subId, name);
    },
    removeMultiColumn: (componentId: string, subId: string, name: string) => {
      if (scoped)
        mapSub(componentId, (ss) =>
          ss.id !== subId
            ? ss
            : { ...ss, valueColumns: (ss.valueColumns ?? []).filter((c) => c !== name) },
        );
      else removeMultiColumnBase(componentId, subId, name);
    },
    addExtraColumn: (componentId: string, subId: string, label: string) => {
      if (scoped)
        mapSub(componentId, (ss) =>
          ss.id !== subId
            ? ss
            : { ...ss, extraColumns: [...(ss.extraColumns ?? []), { key: nid("ec"), label }] },
        );
      else addExtraColumnBase(componentId, subId, label);
    },
    removeExtraColumn: (componentId: string, subId: string, key: string) => {
      if (scoped)
        mapSub(componentId, (ss) =>
          ss.id !== subId
            ? ss
            : { ...ss, extraColumns: (ss.extraColumns ?? []).filter((c) => c.key !== key) },
        );
      else removeExtraColumnBase(componentId, subId, key);
    },
  };
}