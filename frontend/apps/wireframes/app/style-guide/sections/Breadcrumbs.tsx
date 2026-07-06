function ChevronRight() {
  return (
    <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  )
}

function HomeIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  )
}

const crumbs = [
  { label: "Home", href: "#" },
  { label: "Properties", href: "#" },
  { label: "Boston", href: "#" },
  { label: "Unit 2A", href: "#", current: true },
]

export default function Breadcrumbs() {
  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Breadcrumbs</h2>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Default</h3>
        <nav className="flex items-center gap-1">
          {crumbs.map((crumb, i) => (
            <div key={crumb.label} className="flex items-center gap-1">
              {i > 0 && <ChevronRight />}
              {crumb.current ? (
                <span className="text-sm font-medium text-slate-900">{crumb.label}</span>
              ) : (
                <a href={crumb.href} className="text-sm text-slate-500 hover:text-blue-600 transition-colors">
                  {crumb.label}
                </a>
              )}
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">With Home Icon</h3>
        <nav className="flex items-center gap-1">
          <a href="#" className="text-slate-400 hover:text-blue-600 transition-colors">
            <HomeIcon />
          </a>
          {crumbs.slice(1).map((crumb) => (
            <div key={crumb.label} className="flex items-center gap-1">
              <ChevronRight />
              {crumb.current ? (
                <span className="text-sm font-medium text-slate-900">{crumb.label}</span>
              ) : (
                <a href={crumb.href} className="text-sm text-slate-500 hover:text-blue-600 transition-colors">
                  {crumb.label}
                </a>
              )}
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Slash Separator</h3>
        <nav className="flex items-center gap-2">
          {crumbs.map((crumb, i) => (
            <div key={crumb.label} className="flex items-center gap-2">
              {i > 0 && <span className="text-slate-300">/</span>}
              {crumb.current ? (
                <span className="text-sm font-medium text-slate-900">{crumb.label}</span>
              ) : (
                <a href={crumb.href} className="text-sm text-slate-500 hover:text-blue-600 transition-colors">
                  {crumb.label}
                </a>
              )}
            </div>
          ))}
        </nav>
      </div>
    </section>
  )
}
