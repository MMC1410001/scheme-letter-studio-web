import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

interface Props {
  value: string | number;
  onChange: (v: string) => void;
  type?: "text" | "number";
  align?: "left" | "right";
  suffix?: string;
  className?: string;
}

export function EditableCell({ value, onChange, type = "text", align = "left", suffix, className }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      ref.current?.focus();
      ref.current?.select();
    }
  }, [editing]);

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    setEditing(false);
    if (draft !== String(value)) onChange(draft);
  };

  const invalid = type === "number" && (Number(draft) < 0 || Number(draft) > 100 || isNaN(Number(draft)));

  if (editing) {
    return (
      <input
        ref={ref}
        type={type}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") {
            setDraft(String(value));
            setEditing(false);
          }
        }}
        className={cn(
          "excel-input",
          align === "right" && "text-right tabular-nums",
          invalid && "text-destructive font-bold",
          className,
        )}
      />
    );
  }

  return (
    <div
      onClick={() => setEditing(true)}
      className={cn(
        "w-full h-full px-2 py-1 text-[13px] text-left truncate cursor-cell min-h-[32px] flex items-center",
        align === "right" && "justify-end text-right tabular-nums",
        className,
      )}
    >
      {value}
      {suffix}
    </div>
  );
}
