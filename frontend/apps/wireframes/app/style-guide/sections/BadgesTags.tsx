function XIcon() {
  return (
    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

const badges = [
  { label: "Available Now", bg: "bg-green-100", text: "text-green-800" },
  { label: "Available Soon", bg: "bg-amber-100", text: "text-amber-800" },
  { label: "Unavailable", bg: "bg-red-100", text: "text-red-800" },
  { label: "New Listing", bg: "bg-blue-100", text: "text-blue-800" },
  { label: "Pet-friendly", bg: "bg-purple-100", text: "text-purple-800" },
  { label: "Featured", bg: "bg-teal-100", text: "text-teal-800" },
  { label: "Price Drop", bg: "bg-pink-100", text: "text-pink-800" },
  { label: "Default", bg: "bg-slate-100", text: "text-slate-700" },
]

const solidBadges = [
  { label: "Primary", bg: "bg-blue-600", text: "text-white" },
  { label: "Secondary", bg: "bg-teal-600", text: "text-white" },
  { label: "Success", bg: "bg-green-600", text: "text-white" },
  { label: "Danger", bg: "bg-red-600", text: "text-white" },
  { label: "Warning", bg: "bg-amber-500", text: "text-white" },
  { label: "Neutral", bg: "bg-slate-600", text: "text-white" },
]

const tags = ["Pool", "Gym", "Parking", "Pet-friendly", "Laundry", "Rooftop", "Balcony", "Concierge"]

export default function BadgesTags() {
  return (
    <section className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Badges &amp; Tags</h2>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Soft Badges</h3>
        <div className="flex flex-wrap gap-2">
          {badges.map((b) => (
            <span key={b.label} className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${b.bg} ${b.text}`}>
              {b.label}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Solid Badges</h3>
        <div className="flex flex-wrap gap-2">
          {solidBadges.map((b) => (
            <span key={b.label} className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${b.bg} ${b.text}`}>
              {b.label}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Badge Sizes</h3>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">XS</span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">Small</span>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">Medium</span>
          <span className="inline-flex items-center px-4 py-1.5 rounded-full text-base font-medium bg-blue-100 text-blue-800">Large</span>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Tag Chips (dismissible)</h3>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span key={tag} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-default">
              {tag}
              <button className="text-slate-400 hover:text-slate-600 transition-colors">
                <XIcon />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Status Dot Badges</h3>
        <div className="flex flex-wrap gap-4">
          <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
            <span className="h-2 w-2 rounded-full bg-green-500" /> Online
          </span>
          <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Away
          </span>
          <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
            <span className="h-2 w-2 rounded-full bg-red-500" /> Busy
          </span>
          <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
            <span className="h-2 w-2 rounded-full bg-slate-300" /> Offline
          </span>
        </div>
      </div>
    </section>
  )
}
