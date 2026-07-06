import type { RefObject } from "react";
import HamburgerButton from "./HamburgerButton";
import ProfileMenu from "./ProfileMenu";

interface TopBarProps {
  mobileNavOpen: boolean;
  onHamburgerClick: () => void;
  hamburgerRef: RefObject<HTMLButtonElement | null>;
}

export default function TopBar({ mobileNavOpen, onHamburgerClick, hamburgerRef }: TopBarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4">
      <HamburgerButton ref={hamburgerRef} isOpen={mobileNavOpen} onClick={onHamburgerClick} />
      <ProfileMenu />
    </header>
  );
}
