"use client";

import { useEffect, useRef, type RefObject } from "react";
import NavList from "./NavList";

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}

export default function MobileNavDrawer({ isOpen, onClose, triggerRef }: MobileNavDrawerProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Move focus into the dialog on open; return it to the trigger when it closes (or unmounts).
  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current?.focus();
    const trigger = triggerRef.current;
    return () => {
      trigger?.focus();
    };
  }, [isOpen, triggerRef]);

  // Escape-to-close and Tab focus trap — listener only registered while the drawer is open.
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }

      if (e.key === "Tab") {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => !el.hasAttribute("disabled"));

        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;
        const activeInList = active !== null && focusable.includes(active);

        if (e.shiftKey && (active === first || !activeInList)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-900/40"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] p-4 outline-none"
      >
        <div className="mb-2 flex h-14 items-center px-1">
          <span className="text-lg font-semibold tracking-tight text-[var(--color-text-base)]">
            Vibe App
          </span>
        </div>
        <NavList onItemClick={onClose} />
      </div>
    </>
  );
}
