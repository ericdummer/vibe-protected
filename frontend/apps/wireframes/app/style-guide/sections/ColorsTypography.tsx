const swatches = [
  { label: "Primary", bg: "bg-blue-600", hex: "#2563eb", light: false },
  { label: "Secondary", bg: "bg-teal-600", hex: "#0d9488", light: false },
  { label: "Accent", bg: "bg-amber-500", hex: "#f59e0b", light: false },
  { label: "Success", bg: "bg-green-600", hex: "#16a34a", light: false },
  { label: "Danger", bg: "bg-red-600", hex: "#dc2626", light: false },
  { label: "Surface", bg: "bg-slate-50", hex: "#f8fafc", light: true },
  { label: "Border", bg: "bg-slate-200", hex: "#e2e8f0", light: true },
  { label: "Text Base", bg: "bg-slate-900", hex: "#171717", light: false },
  { label: "Text Muted", bg: "bg-slate-500", hex: "#64748b", light: false },
  { label: "Background", bg: "bg-white", hex: "#ffffff", light: true },
]

export default function ColorsTypography() {
  return (
    <section className="p-8 space-y-10">
      <h2 className="text-2xl font-bold text-slate-900">Colors &amp; Typography</h2>

      <div>
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Color Palette</h3>
        <div className="grid grid-cols-5 gap-4">
          {swatches.map((s) => (
            <div key={s.label} className="space-y-2">
              <div
                className={`${s.bg} h-16 rounded-lg border border-slate-200 flex items-end p-2`}
              >
                <span className={`text-xs font-mono ${s.light ? "text-slate-600" : "text-white"}`}>
                  {s.hex}
                </span>
              </div>
              <p className="text-sm text-slate-700 font-medium">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Typography Scale</h3>
        <div className="space-y-4 border border-slate-200 rounded-xl p-6 bg-white">
          <div className="flex items-baseline gap-6 border-b border-slate-100 pb-4">
            <span className="text-xs text-slate-400 w-12 shrink-0">H1</span>
            <p className="text-4xl font-bold text-slate-900">Apartment Living</p>
          </div>
          <div className="flex items-baseline gap-6 border-b border-slate-100 pb-4">
            <span className="text-xs text-slate-400 w-12 shrink-0">H2</span>
            <p className="text-3xl font-bold text-slate-900">Apartment Living</p>
          </div>
          <div className="flex items-baseline gap-6 border-b border-slate-100 pb-4">
            <span className="text-xs text-slate-400 w-12 shrink-0">H3</span>
            <p className="text-2xl font-semibold text-slate-900">Apartment Living</p>
          </div>
          <div className="flex items-baseline gap-6 border-b border-slate-100 pb-4">
            <span className="text-xs text-slate-400 w-12 shrink-0">H4</span>
            <p className="text-xl font-semibold text-slate-900">Apartment Living</p>
          </div>
          <div className="flex items-baseline gap-6 border-b border-slate-100 pb-4">
            <span className="text-xs text-slate-400 w-12 shrink-0">Body</span>
            <p className="text-base text-slate-700">Find your perfect home with Best Renter. Browse thousands of verified listings across Boston and surrounding areas.</p>
          </div>
          <div className="flex items-baseline gap-6 border-b border-slate-100 pb-4">
            <span className="text-xs text-slate-400 w-12 shrink-0">Small</span>
            <p className="text-sm text-slate-500">Available Now · 2 beds · 1 bath · 1,050 sqft</p>
          </div>
          <div className="flex items-baseline gap-6">
            <span className="text-xs text-slate-400 w-12 shrink-0">Mono</span>
            <p className="text-sm font-mono text-slate-600">$2,850 / month · Unit 2A</p>
          </div>
        </div>
      </div>
    </section>
  )
}
