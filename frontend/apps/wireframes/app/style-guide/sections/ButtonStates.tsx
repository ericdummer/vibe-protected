function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  )
}

function HeartIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  )
}

export default function ButtonStates() {
  return (
    <section className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Button States</h2>

      <div className="grid grid-cols-2 gap-8">
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Primary</h3>
          <div className="flex flex-wrap gap-3">
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              Default
            </button>
            <button className="px-4 py-2 bg-blue-700 text-white rounded-lg text-sm font-medium">
              Hover
            </button>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium flex items-center gap-2">
              <Spinner /> Loading
            </button>
            <button disabled className="px-4 py-2 bg-blue-300 text-white rounded-lg text-sm font-medium cursor-not-allowed">
              Disabled
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Secondary</h3>
          <div className="flex flex-wrap gap-3">
            <button className="px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 transition-colors">
              Default
            </button>
            <button className="px-4 py-2 bg-teal-700 text-white rounded-lg text-sm font-medium">
              Hover
            </button>
            <button className="px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium flex items-center gap-2">
              <Spinner /> Loading
            </button>
            <button disabled className="px-4 py-2 bg-teal-300 text-white rounded-lg text-sm font-medium cursor-not-allowed">
              Disabled
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Ghost / Outline</h3>
          <div className="flex flex-wrap gap-3">
            <button className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
              Default
            </button>
            <button className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium bg-slate-50">
              Hover
            </button>
            <button disabled className="px-4 py-2 border border-slate-200 text-slate-400 rounded-lg text-sm font-medium cursor-not-allowed">
              Disabled
            </button>
            <button className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 transition-colors">
              Outlined Primary
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Danger</h3>
          <div className="flex flex-wrap gap-3">
            <button className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">
              Default
            </button>
            <button className="px-4 py-2 bg-red-700 text-white rounded-lg text-sm font-medium">
              Hover
            </button>
            <button className="px-4 py-2 border border-red-600 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors">
              Outlined
            </button>
            <button disabled className="px-4 py-2 bg-red-300 text-white rounded-lg text-sm font-medium cursor-not-allowed">
              Disabled
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Sizes</h3>
        <div className="flex flex-wrap items-center gap-3">
          <button className="px-3 py-1.5 bg-blue-600 text-white rounded text-xs font-medium hover:bg-blue-700 transition-colors">
            Small
          </button>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            Medium
          </button>
          <button className="px-6 py-3 bg-blue-600 text-white rounded-lg text-base font-medium hover:bg-blue-700 transition-colors">
            Large
          </button>
          <button className="px-8 py-4 bg-blue-600 text-white rounded-xl text-lg font-semibold hover:bg-blue-700 transition-colors">
            XLarge
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Icon &amp; Pill Buttons</h3>
        <div className="flex flex-wrap items-center gap-3">
          <button className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            <PlusIcon />
          </button>
          <button className="p-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors">
            <HeartIcon />
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            <PlusIcon /> Add Property
          </button>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-full text-sm font-medium hover:bg-blue-700 transition-colors">
            Pill Button
          </button>
          <button className="px-4 py-2 border border-blue-600 text-blue-600 rounded-full text-sm font-medium hover:bg-blue-50 transition-colors">
            Pill Outlined
          </button>
        </div>
      </div>
    </section>
  )
}
