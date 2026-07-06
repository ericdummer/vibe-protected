import AppSidebar from "@/components/AppSidebar";
import TopBar from "@/components/TopBar";

export default function ItemsPage() {
  return (
    <div className="flex h-screen overflow-hidden bg-[var(--color-background)]">
      <AppSidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar title="Items" />
        <main className="flex-1 overflow-y-auto px-6 py-8">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-semibold text-[var(--color-text-base)]">Items</h1>
              <button className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-primary-fg)] hover:opacity-90 transition-opacity">
                New Item
              </button>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-12 text-center">
              <p className="text-sm text-[var(--color-text-muted)]">No items yet. Create your first one above.</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
