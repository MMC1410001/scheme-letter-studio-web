import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  value: number | null;
  onCommit: (v: number | null) => void;
  allowNull?: boolean;
  prefix?: string;
  suffix?: string;
  className?: string;
  align?: "left" | "right";
}

export function EditableNumber({ value, onCommit, allowNull, prefix, suffix, className, align = "right" }: Props) {
  const [local, setLocal] = useState<string>(value === null ? "" : String(value));

  useEffect(() => {
    setLocal(value === null ? "" : String(value));
  }, [value]);

  const commit = () => {
    if (local.trim() === "") {
      if (allowNull) {
        onCommit(null);
      } else {
        setLocal(value === null ? "" : String(value));
      }
      return;
    }
    const n = Number(local);
    if (Number.isNaN(n)) {
      setLocal(value === null ? "" : String(value));
      return;
    }
    onCommit(n);
  };

  return (
    <div className={cn("relative flex items-center h-full w-full", className)}>
      {prefix && (
        <span className="absolute left-2 text-[10px] text-muted-foreground pointer-events-none">{prefix}</span>
      )}
      <input
        type="text"
        inputMode="decimal"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") {
            setLocal(value === null ? "" : String(value));
            (e.target as HTMLInputElement).blur();
          }
        }}
        className={cn(
          "excel-input font-semibold tabular-nums",
          align === "right" ? "text-right" : "text-left",
          prefix ? "pl-5" : "",
          suffix ? "pr-5" : ""
        )}
      />
      {suffix && (
        <span className="absolute right-2 text-[10px] text-muted-foreground pointer-events-none">{suffix}</span>
      )}
    </div>
  );
}