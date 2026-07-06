"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { handleSignOut } from "@/app/actions";

interface ProfileMenuProps {
  userName?: string | null;
}

function getInitials(userName?: string | null): string {
  if (!userName || !userName.trim()) return "U";
  const parts = userName.trim().split(/\s+/);
  const initials = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "");
  return initials.join("") || "PM";
}

export default function ProfileMenu({ userName }: ProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Escape-to-close (returns focus to the toggle) and outside-click-to-close.
  useEffect(() => {
    if (!isOpen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    }

    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={toggleRef}
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label="Profile menu"
        className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-primary-fg)]"
      >
        {getInitials(userName)}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Profile menu"
          className="absolute right-0 z-50 mt-2 w-44 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] py-1 shadow-lg"
        >
          <Link
            href="/profile"
            role="menuitem"
            onClick={() => setIsOpen(false)}
            className="block px-4 py-2 text-sm text-[var(--color-text-base)] hover:bg-[var(--color-background)]"
          >
            Profile
          </Link>
          <form action={handleSignOut}>
            <button
              type="submit"
              role="menuitem"
              className="w-full px-4 py-2 text-left text-sm text-[var(--color-text-base)] hover:bg-[var(--color-background)]"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
