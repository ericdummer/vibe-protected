export default function CallToAction() {
  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Call to Action</h2>

      {/* Primary CTA */}
      <div className="bg-blue-600 rounded-2xl px-10 py-12 text-center text-white space-y-4">
        <h2 className="text-3xl font-bold">Ready to find your next home?</h2>
        <p className="text-blue-200 text-lg max-w-xl mx-auto">
          Join 50,000+ renters who found their perfect apartment through Best Renter. No broker fees, no surprises.
        </p>
        <div className="flex justify-center gap-4 pt-2">
          <button className="px-8 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition-colors">
            Browse listings
          </button>
          <button className="px-8 py-3 border border-blue-400 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors">
            Learn more
          </button>
        </div>
      </div>

      {/* Dark CTA */}
      <div className="bg-slate-900 rounded-2xl px-10 py-12 text-center text-white space-y-4">
        <p className="text-sm font-semibold text-slate-400 uppercase tracking-wider">For property managers</p>
        <h2 className="text-3xl font-bold">Grow your portfolio with confidence</h2>
        <p className="text-slate-400 text-lg max-w-xl mx-auto">
          Best Renter gives you the tools to manage any size portfolio — from 5 units to 5,000.
        </p>
        <div className="flex justify-center gap-4 pt-2">
          <button className="px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors">
            Start free trial
          </button>
          <button className="px-8 py-3 border border-slate-600 text-slate-300 rounded-lg font-semibold hover:bg-slate-800 transition-colors">
            Schedule a demo
          </button>
        </div>
      </div>

      {/* Teal CTA */}
      <div className="bg-teal-600 rounded-2xl px-10 py-10 flex items-center justify-between gap-8">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-white">Have a maintenance issue?</h2>
          <p className="text-teal-100">Submit a request and your property manager will respond within 24 hours.</p>
        </div>
        <button className="shrink-0 px-6 py-3 bg-white text-teal-700 rounded-lg font-semibold hover:bg-teal-50 transition-colors">
          Submit request
        </button>
      </div>
    </section>
  )
}
