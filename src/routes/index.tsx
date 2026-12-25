import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-6">
      <div className="max-w-xl w-full bg-white rounded-2xl border border-border shadow-sm p-8 text-center">
        <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2">
          Acme Paints
        </div>
        <h1 className="text-2xl font-black tracking-tight mb-2">Scheme Letter Generator</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Internal wireframe for building monthly scheme letters across 28 regions.
        </p>
        <Link
          to="/inbill"
          className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-6 py-3 text-sm font-bold hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all"
        >
          Open Scheme Letter →
        </Link>
        <p className="text-[11px] text-muted-foreground mt-4">
          In-Bill, Value Slabs, and upcoming schemes — all in one editor.
        </p>
      </div>
    </div>
  );
}
