"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type SearchableOption = {
  value: string;
  label: string;
};

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Search…",
  disabled,
  emptyLabel = "No matches",
  name,
}: {
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  emptyLabel?: string;
  name?: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, 80);
    return options
      .filter((o) => o.label.toLowerCase().includes(q))
      .slice(0, 80);
  }, [options, query]);

  return (
    <div className="relative">
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <Input
        value={open ? query : selected?.label ?? ""}
        disabled={disabled}
        placeholder={placeholder}
        className="h-11 text-base capitalize md:text-base"
        onFocus={() => {
          setOpen(true);
          setQuery("");
        }}
        onChange={(e) => {
          setOpen(true);
          setQuery(e.target.value);
        }}
        onBlur={() => {
          // Allow click on option before closing
          window.setTimeout(() => setOpen(false), 120);
        }}
        autoComplete="off"
      />
      {open && !disabled ? (
        <ul
          className={cn(
            "absolute z-40 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-border bg-card py-1 shadow-lg",
          )}
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">
              {emptyLabel}
            </li>
          ) : (
            filtered.map((opt) => (
              <li key={opt.value}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full px-3 py-2.5 text-left text-sm capitalize transition-colors duration-150 hover:bg-muted",
                    opt.value === value && "bg-muted font-medium",
                  )}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(opt.value);
                    setQuery("");
                    setOpen(false);
                  }}
                >
                  {opt.label}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
