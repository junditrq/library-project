"use client";

import type { KeyboardEvent } from "react";

import { TableRow } from "@/components/ui/table";

const INTERACTIVE_SELECTOR =
  "button, a, input, select, textarea, [role='button'], [role='menuitem']";

type ClickableTableRowProps = {
  onActivate: () => void;
  label: string;
  children: React.ReactNode;
};

export function ClickableTableRow({
  onActivate,
  label,
  children,
}: ClickableTableRowProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLTableRowElement>) {
    if (event.target !== event.currentTarget) {
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onActivate();
    }
  }

  return (
    <TableRow
      tabIndex={0}
      aria-label={label}
      aria-haspopup="dialog"
      className="cursor-pointer focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none"
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest(INTERACTIVE_SELECTOR)
        ) {
          return;
        }

        onActivate();
      }}
      onKeyDown={handleKeyDown}
    >
      {children}
    </TableRow>
  );
}
