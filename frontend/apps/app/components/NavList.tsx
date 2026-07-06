"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./nav-items";

interface NavListProps {
  onItemClick?: () => void;
  className?: string;
}

// Longest-prefix match against the current pathname so nested routes
// (e.g. /items/abc-123) activate their parent nav item.
function findActiveHref(pathname: string): string | null {
  let bestMatch: string | null = null;
  for (const item of NAV_ITEMS) {
    const isExactMatch = pathname === item.href;
    const isNestedMatch = pathname.startsWith(`${item.href}/`);
    if (isExactMatch || isNestedMatch) {
      if (!bestMatch || item.href.length > bestMatch.length) {
        bestMatch = item.href;
      }
    }
  }
  return bestMatch;
}

export default function NavList({ onItemClick, className }: NavListProps) {
  const pathname = usePathname();
  const activeHref = findActiveHref(pathname ?? "");

  return (
    <ul className={className ?? "flex flex-col gap-1"}>
      {NAV_ITEMS.map((item) => {
        const isActive = item.href === activeHref;
        return (
          <li key={item.href}>
            {item.disabled ? (
              <span
                aria-disabled="true"
                className="flex items-center px-3 py-2 text-sm font-medium rounded-[var(--radius-md)] text-[var(--color-text-muted)] opacity-50 cursor-not-allowed"
              >
                {item.label}
              </span>
            ) : (
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                onClick={() => onItemClick?.()}
                className={
                  isActive
                    ? "flex items-center px-3 py-2 text-sm font-medium rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-primary-fg)]"
                    : "flex items-center px-3 py-2 text-sm font-medium rounded-[var(--radius-md)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-background)] hover:text-[var(--color-primary)]"
                }
              >
                {item.label}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
