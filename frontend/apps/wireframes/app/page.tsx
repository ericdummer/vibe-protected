import WireframesShell from "./_components/WireframesShell"

export default function WireframesIndex() {
  return (
    <WireframesShell>
      <div className="flex h-full items-center justify-center" style={{ color: "var(--color-text-muted)" }}>
        <div className="text-center">
          <p className="text-2xl mb-2">←</p>
          <p className="text-sm">Select a flow from the sidebar</p>
        </div>
      </div>
    </WireframesShell>
  )
}
