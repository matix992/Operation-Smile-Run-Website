"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

/** Expands or collapses every award accordion on the page. */
export function ExpandAll() {
  const [open, setOpen] = useState(true);
  return (
    <button
      type="button"
      className="btn btn--secondary btn--sm"
      aria-pressed={!open}
      onClick={() => {
        const next = !open;
        document.querySelectorAll<HTMLDetailsElement>("details[data-award-group]").forEach((d) => (d.open = next));
        setOpen(next);
      }}
    >
      <Icon name="chevronDown" size="s" style={{ transform: open ? "rotate(180deg)" : undefined }} />
      {open ? "Contraer todo" : "Expandir todo"}
    </button>
  );
}
