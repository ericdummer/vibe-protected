function SearchIcon() {
  return (
    <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg className="h-5 w-5 text-blue-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  )
}

export default function HeroSection() {
  return (
    <div className="space-y-0">
      {/* Hero variant 1: Search hero */}
      <section className="bg-gradient-to-br from-blue-700 to-blue-900 text-white px-8 py-20">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <span className="inline-block px-3 py-1 bg-blue-600 rounded-full text-sm font-medium text-blue-100">
            Boston&apos;s #1 Property Management Platform
          </span>
          <h1 className="text-5xl font-bold leading-tight">
            Find your perfect apartment in Boston
          </h1>
          <p className="text-xl text-blue-200">
            Browse verified listings, apply online, and manage your tenancy — all in one place.
          </p>
          <div className="flex items-center gap-2 bg-white rounded-xl p-2 max-w-xl mx-auto shadow-lg">
            <SearchIcon />
            <input
              type="text"
              placeholder="Search by neighborhood, address, or zip code..."
              className="flex-1 text-slate-700 placeholder-slate-400 text-sm outline-none bg-transparent"
            />
            <button className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              Search
            </button>
          </div>
          <p className="text-sm text-blue-300">
            Popular: <a href="#" className="underline hover:text-white transition-colors">South End</a> · <a href="#" className="underline hover:text-white transition-colors">Back Bay</a> · <a href="#" className="underline hover:text-white transition-colors">Fenway</a> · <a href="#" className="underline hover:text-white transition-colors">Cambridge</a>
          </p>
        </div>
      </section>

      {/* Hero variant 2: Feature highlight split */}
      <section className="p-8">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Hero — Feature Highlight Variant</h2>
        <div className="grid grid-cols-2 gap-12 items-center bg-white rounded-2xl border border-slate-200 p-8">
          <div className="space-y-6">
            <span className="inline-block px-3 py-1 bg-teal-100 text-teal-700 rounded-full text-sm font-medium">
              For Property Managers
            </span>
            <h2 className="text-4xl font-bold text-slate-900 leading-tight">
              Manage your entire portfolio in one dashboard
            </h2>
            <p className="text-lg text-slate-600">
              From lease signing to maintenance requests, Best Renter gives you the tools to run a professional operation at scale.
            </p>
            <ul className="space-y-3">
              {[
                "Online lease signing and renewals",
                "Automated rent collection with ACH",
                "Maintenance request tracking",
                "Tenant screening and background checks",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckIcon />
                  <span className="text-slate-700">{item}</span>
                </li>
              ))}
            </ul>
            <div className="flex gap-3">
              <button className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors">
                Get started free
              </button>
              <button className="px-6 py-3 border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 transition-colors">
                Watch demo
              </button>
            </div>
          </div>
          <div className="bg-slate-100 rounded-xl h-72 flex items-center justify-center">
            <span className="text-slate-400 text-sm">Dashboard screenshot</span>
          </div>
        </div>
      </section>
    </div>
  )
}
