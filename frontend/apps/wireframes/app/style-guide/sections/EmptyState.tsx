function SearchIcon() {
  return (
    <svg className="h-16 w-16 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  )
}

function InboxIcon() {
  return (
    <svg className="h-16 w-16 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
    </svg>
  )
}

export default function EmptyState() {
  return (
    <section className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Empty States</h2>

      <div className="grid grid-cols-2 gap-6">
        {/* No results */}
        <div className="bg-white border border-slate-200 rounded-2xl p-10 flex flex-col items-center text-center gap-4">
          <div className="h-24 w-24 bg-slate-100 rounded-full flex items-center justify-center">
            <SearchIcon />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">No properties found</h3>
            <p className="text-sm text-slate-500 max-w-xs">
              We couldn&apos;t find any listings matching your current filters. Try adjusting your search criteria.
            </p>
          </div>
          <div className="flex gap-3">
            <button className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
              Clear filters
            </button>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              Browse all listings
            </button>
          </div>
        </div>

        {/* No messages */}
        <div className="bg-white border border-slate-200 rounded-2xl p-10 flex flex-col items-center text-center gap-4">
          <div className="h-24 w-24 bg-blue-50 rounded-full flex items-center justify-center">
            <InboxIcon />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">No messages yet</h3>
            <p className="text-sm text-slate-500 max-w-xs">
              When you contact a property manager or submit an application, your conversations will appear here.
            </p>
          </div>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            Browse properties
          </button>
        </div>
      </div>

      {/* Inline empty state */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Inline / Table Empty State</h3>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider grid grid-cols-4 gap-4">
            <span>Unit</span><span>Tenant</span><span>Rent</span><span>Status</span>
          </div>
          <div className="px-5 py-12 flex flex-col items-center gap-3 text-center">
            <svg className="h-10 w-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <p className="text-sm font-medium text-slate-700">No units match your search</p>
            <p className="text-xs text-slate-400">Try a different search term or <a href="#" className="text-blue-600 hover:underline">add a new unit</a></p>
          </div>
        </div>
      </div>
    </section>
  )
}
