function Tooltip({ children, label, position }: { children: React.ReactNode; label: string; position: "top" | "bottom" | "left" | "right" }) {
  const positionClasses = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2",
  }

  const arrowClasses = {
    top: "top-full left-1/2 -translate-x-1/2 border-t-slate-800 border-x-transparent border-b-transparent",
    bottom: "bottom-full left-1/2 -translate-x-1/2 border-b-slate-800 border-x-transparent border-t-transparent",
    left: "left-full top-1/2 -translate-y-1/2 border-l-slate-800 border-y-transparent border-r-transparent",
    right: "right-full top-1/2 -translate-y-1/2 border-r-slate-800 border-y-transparent border-l-transparent",
  }

  return (
    <div className="relative inline-flex">
      <div className={`absolute z-10 ${positionClasses[position]}`}>
        <div className="bg-slate-800 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-lg">
          {label}
        </div>
        <div className={`absolute w-0 h-0 border-4 ${arrowClasses[position]}`} />
      </div>
      {children}
    </div>
  )
}

function InfoIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

export default function Tooltips() {
  return (
    <section className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Tooltips</h2>
      <p className="text-sm text-slate-500">Shown statically for style reference. In production, tooltips appear on hover.</p>

      <div className="flex flex-wrap items-center gap-16 py-8">
        <Tooltip label="Tooltip on top" position="top">
          <button className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
            Hover top
          </button>
        </Tooltip>

        <Tooltip label="Tooltip on bottom" position="bottom">
          <button className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
            Hover bottom
          </button>
        </Tooltip>

        <Tooltip label="Tooltip on left" position="left">
          <button className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
            Hover left
          </button>
        </Tooltip>

        <Tooltip label="Tooltip on right" position="right">
          <button className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
            Hover right
          </button>
        </Tooltip>
      </div>

      <div className="flex flex-wrap items-center gap-16 py-8">
        <Tooltip label="Saved to favorites" position="top">
          <button className="p-2 border border-slate-300 text-slate-500 rounded-lg hover:bg-slate-50 transition-colors">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>
        </Tooltip>

        <Tooltip label="Verified by Best Renter — all units are inspected before listing" position="right">
          <span className="text-blue-600 cursor-help"><InfoIcon /></span>
        </Tooltip>

        <Tooltip label="This unit is no longer available" position="top">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 cursor-help">
            Unavailable
          </span>
        </Tooltip>
      </div>
    </section>
  )
}
