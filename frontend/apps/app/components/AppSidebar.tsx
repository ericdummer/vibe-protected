import NavList from "./NavList";

export default function AppSidebar() {
  return (
    <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex h-14 items-center border-b border-[var(--color-border)] px-4">
        <span className="text-lg font-semibold tracking-tight text-[var(--color-text-base)]">
          Vibe App
        </span>
      </div>
      <nav className="flex-1 overflow-y-auto p-3">
        <NavList />
      </nav>
    </aside>
  );
}
