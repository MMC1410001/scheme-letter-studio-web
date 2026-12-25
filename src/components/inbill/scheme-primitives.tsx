import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ALL_PRODUCTS } from "@/lib/inbill-data";
import { Check, Plus, X } from "lucide-react";

// ---------------- EditableText ----------------
export function EditableText({
  value,
  onCommit,
  placeholder,
  className,
  multiline,
}: {
  value: string;
  onCommit: (v: string) => void;
  placeholder?: string;
  className?: string;
  multiline?: boolean;
}) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  const Tag: any = multiline ? "textarea" : "input";
  return (
    <Tag
      value={local}
      placeholder={placeholder}
      onChange={(e: any) => setLocal(e.target.value)}
      onBlur={() => local !== value && onCommit(local)}
      onKeyDown={(e: any) => {
        if (!multiline && e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      className={cn(
        "bg-transparent border border-transparent hover:border-border focus:border-primary focus:outline-none rounded px-1.5 py-0.5 transition-colors",
        className
      )}
    />
  );
}

// ---------------- SchemeSectionCard ----------------
export function SchemeSectionCard({
  title,
  onTitleChange,
  dateRange,
  onDateRangeChange,
  intro,
  onIntroChange,
  footnote,
  children,
  toolbar,
}: {
  title: string;
  onTitleChange?: (v: string) => void;
  dateRange?: [string, string];
  onDateRangeChange?: (v: [string, string]) => void;
  intro?: string;
  onIntroChange?: (v: string) => void;
  footnote?: string;
  children: React.ReactNode;
  toolbar?: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-white shadow-sm overflow-hidden">
      <header className="px-4 py-3 border-b border-border bg-[#FAFBFC] flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {onTitleChange ? (
            <EditableText
              value={title}
              onCommit={onTitleChange}
              className="text-[14px] font-black text-foreground w-full"
            />
          ) : (
            <h2 className="text-[14px] font-black text-foreground px-1.5">{title}</h2>
          )}
          {dateRange && onDateRangeChange && (
            <div className="flex items-center gap-2 mt-1 text-[11px]">
              <input
                type="date"
                value={dateRange[0]}
                onChange={(e) => onDateRangeChange([e.target.value, dateRange[1]])}
                className="bg-transparent border border-border rounded px-1.5 py-0.5 font-semibold text-foreground"
              />
              <span className="text-muted-foreground">→</span>
              <input
                type="date"
                value={dateRange[1]}
                onChange={(e) => onDateRangeChange([dateRange[0], e.target.value])}
                className="bg-transparent border border-border rounded px-1.5 py-0.5 font-semibold text-foreground"
              />
            </div>
          )}
          {onIntroChange && (
            <EditableText
              value={intro ?? ""}
              onCommit={onIntroChange}
              placeholder="Add an intro line…"
              className="text-[11px] text-muted-foreground w-full mt-1"
            />
          )}
        </div>
        {toolbar && <div className="shrink-0">{toolbar}</div>}
      </header>
      <div className="p-4 space-y-3">{children}</div>
      {footnote && (
        <div className="px-4 pb-3 text-[10px] text-muted-foreground italic">{footnote}</div>
      )}
    </section>
  );
}

// ---------------- ProductChips ----------------
export function ProductChips({
  selected,
  onChange,
  placeholder = "Add product…",
}: {
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const matches = ALL_PRODUCTS.filter(
    (p) => !selected.includes(p) && p.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 8);

  const add = (p: string) => {
    if (!p.trim() || selected.includes(p)) return;
    onChange([...selected, p]);
    setQuery("");
  };

  return (
    <div ref={ref} className="relative">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg border border-border bg-white min-h-[36px]">
        {selected.length === 0 && (
          <span className="text-[11px] text-muted-foreground/70 italic px-1.5">All products</span>
        )}
        {selected.map((p) => {
          const known = ALL_PRODUCTS.includes(p);
          return (
            <span
              key={p}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold",
                known
                  ? "bg-primary/10 text-primary border border-primary/20"
                  : "bg-amber-100 text-amber-800 border border-amber-300"
              )}
              title={known ? "" : "Not in catalog"}
            >
              {p}
              <button
                onClick={() => onChange(selected.filter((x) => x !== p))}
                className="hover:opacity-70"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          );
        })}
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && query.trim()) {
              e.preventDefault();
              add(query.trim());
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className="flex-1 min-w-[120px] bg-transparent text-[11px] px-1 py-0.5 outline-none"
        />
      </div>
      {open && (matches.length > 0 || query.trim()) && (
        <div className="absolute z-30 mt-1 w-full bg-white border border-border rounded-lg shadow-lg max-h-56 overflow-auto">
          {matches.map((p) => (
            <button
              key={p}
              onClick={() => add(p)}
              className="w-full text-left px-3 py-1.5 text-[11px] hover:bg-muted flex items-center gap-2"
            >
              <Check className="h-3 w-3 opacity-0 group-hover:opacity-100" />
              {p}
            </button>
          ))}
          {query.trim() && !ALL_PRODUCTS.some((p) => p.toLowerCase() === query.toLowerCase()) && (
            <button
              onClick={() => add(query.trim())}
              className="w-full text-left px-3 py-1.5 text-[11px] hover:bg-muted flex items-center gap-2 border-t border-border"
            >
              <Plus className="h-3 w-3" />
              Add custom: <strong>{query.trim()}</strong>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------- PanelHeader ----------------
export function PanelHeader({ super: superLabel, title, context }: { super: string; title: string; context?: React.ReactNode }) {
  return (
    <div className="px-4 py-2 border-b border-border bg-[#F8F9FA] flex items-center justify-between shrink-0">
      <div className="flex items-center gap-4">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">
            {superLabel}
          </span>
          <h1 className="text-sm font-black text-foreground">{title}</h1>
        </div>
        {context}
      </div>
    </div>
  );
}