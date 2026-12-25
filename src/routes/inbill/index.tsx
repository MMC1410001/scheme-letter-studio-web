import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SchemeSidebar } from "@/components/inbill/SchemeSidebar";
import { SchemeGrid } from "@/components/inbill/SchemeGrid";
import { LiveDelta } from "@/components/inbill/LiveDelta";
import { EditRowModal } from "@/components/inbill/EditRowModal";
import { PreviewModal } from "@/components/inbill/PreviewModal";
import { ValueSlabsPanel } from "@/components/inbill/ValueSlabsPanel";
import { EarlyBirdPanel } from "@/components/inbill/EarlyBirdPanel";
import { PremiumLuxuryPanel } from "@/components/inbill/PremiumLuxuryPanel";
import { SeasonalPanel } from "@/components/inbill/SeasonalPanel";
import { VolumeSlabsPanel } from "@/components/inbill/VolumeSlabsPanel";
import { ImagesPanel } from "@/components/inbill/ImagesPanel";
import { useScheme } from "@/lib/inbill-store";
import { useScheme as useSlabs } from "@/lib/scheme-store";
import { useExtraSchemes } from "@/lib/extra-schemes-store";
import { BLOCKS, type BlockKind } from "@/lib/inbill-data";
import { Eye, ChevronLeft, Share2, Download, Mail, Sparkles } from "lucide-react";

export const Route = createFileRoute("/inbill/")({
  component: SchemeEditor,
});

function SchemeEditor() {
  const { changes, letters, activeLetterId, activeBlockId } = useScheme();
  const slabChanges = useSlabs((s) => s.changes.length);
  const extraChangesMap = useExtraSchemes((s) => s.changes);
  const extraChangeCount = Object.values(extraChangesMap).reduce((a, b) => a + b, 0);
  const totalChanges = changes.length + slabChanges + extraChangeCount;

  const letter = letters.find(l => l.id === activeLetterId);
  const cycle = letter?.cycle || "N/A";
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const activeBlock = BLOCKS.find((b) => b.id === activeBlockId);

  const PANELS: Partial<Record<BlockKind, React.ReactNode>> = {
    inbill: <SchemeGrid />,
    value_slabs: <ValueSlabsPanel />,
    early_bird: <EarlyBirdPanel />,
    premium: <PremiumLuxuryPanel kind="premium" />,
    luxury: <PremiumLuxuryPanel kind="luxury" />,
    seasonal: <SeasonalPanel />,
    volume_slabs: <VolumeSlabsPanel />,
    images: <ImagesPanel />,
  };

  const panel =
    activeBlock && activeBlock.active && PANELS[activeBlock.kind]
      ? PANELS[activeBlock.kind]
      : <ComingSoon label={activeBlock?.group ?? "This scheme"} />;

  // All panels render their own VersionBar internally now.

  return (
    <div className="h-screen flex flex-col bg-background text-foreground overflow-hidden">
      {/* Top bar */}
      <header className="h-14 border-b border-border bg-card/50 backdrop-blur-md flex items-center justify-between px-6 shrink-0 z-20">
        <div className="flex items-center gap-4 min-w-0">
          <Link 
            to="/" 
            className="p-2 hover:bg-muted rounded-full transition-colors text-muted-foreground hover:text-foreground shrink-0"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <div className="h-8 w-[1px] bg-border mx-1 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[14px] font-bold tracking-tight text-foreground truncate">Scheme Letter Generator</h1>
              <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold text-primary uppercase tracking-wide shrink-0">
                Draft
              </span>
            </div>
            <div className="text-[10px] text-muted-foreground font-medium truncate">
              Cycle: <span className="text-foreground/80 font-bold">{cycle}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {totalChanges > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-primary/5 border border-primary/10 text-[10px] font-bold text-primary mr-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              {totalChanges} Changes
            </div>
          )}
          
          <div className="flex items-center gap-1 p-1 bg-muted/30 rounded-lg border border-border/50">
            <Link 
              to="/inbill/email"
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-bold text-primary hover:bg-primary/10 transition-all"
            >
              <Mail className="h-4 w-4" /> Email
            </Link>
            <div className="h-4 w-[1px] bg-border mx-1" />
            <button 
              onClick={() => setIsPreviewOpen(true)}
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground hover:text-foreground transition-all"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground hover:text-foreground transition-all">
              <Share2 className="h-4 w-4" />
            </button>
            <button className="flex items-center gap-2 rounded-md bg-primary text-primary-foreground px-4 py-1.5 text-[11px] font-bold hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all ml-1">
              <Download className="h-4 w-4" /> Export PDF
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex min-h-0 bg-muted/20">
        <SchemeSidebar />
        <main className="flex-1 flex flex-col min-w-0 bg-background/40 backdrop-blur-sm m-2 rounded-xl border border-border overflow-hidden shadow-inner">
          {panel}
        </main>
        <aside className="w-80 shrink-0 m-2 ml-0 overflow-hidden">
          <LiveDelta />
        </aside>
      </div>

      <EditRowModal />
      <PreviewModal open={isPreviewOpen} onClose={() => setIsPreviewOpen(false)} />
    </div>
  );
}

function ComingSoon({ label }: { label: string }) {
  return (
    <div className="flex-1 flex items-center justify-center p-12">
      <div className="max-w-sm text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
          <Sparkles className="h-5 w-5 text-primary" />
        </div>
        <h2 className="text-base font-black text-foreground mb-2">{label} — Coming next round</h2>
        <p className="text-[12px] text-muted-foreground">
          This scheme type is part of the upcoming rollout. Once the data model is locked, it will plug into this same editor.
        </p>
      </div>
    </div>
  );
}
