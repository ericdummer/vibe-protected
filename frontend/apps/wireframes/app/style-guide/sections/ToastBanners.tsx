function CheckCircle() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function XCircle() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function XIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  )
}

export default function ToastBanners() {
  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Toast Banners</h2>
      <p className="text-sm text-slate-500">Shown statically for style reference. In production these appear as transient notifications.</p>

      <div className="grid grid-cols-2 gap-4">
        {/* Success */}
        <div className="flex items-start gap-3 p-4 bg-white rounded-xl shadow-lg border border-slate-100 max-w-sm">
          <span className="text-green-500 mt-0.5"><CheckCircle /></span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900">Payment successful</p>
            <p className="text-sm text-slate-500 mt-0.5">$2,850 rent for June has been received.</p>
          </div>
          <button className="text-slate-400 hover:text-slate-600 transition-colors shrink-0">
            <XIcon />
          </button>
        </div>

        {/* Error */}
        <div className="flex items-start gap-3 p-4 bg-white rounded-xl shadow-lg border border-slate-100 max-w-sm">
          <span className="text-red-500 mt-0.5"><XCircle /></span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900">Payment failed</p>
            <p className="text-sm text-slate-500 mt-0.5">Unable to process your payment. Please try again.</p>
          </div>
          <button className="text-slate-400 hover:text-slate-600 transition-colors shrink-0">
            <XIcon />
          </button>
        </div>

        {/* Warning */}
        <div className="flex items-start gap-3 p-4 bg-white rounded-xl shadow-lg border border-slate-100 max-w-sm">
          <span className="text-amber-500 mt-0.5">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900">Lease expiring soon</p>
            <p className="text-sm text-slate-500 mt-0.5">Your lease ends in 30 days. Renew to avoid vacancy.</p>
          </div>
          <button className="text-slate-400 hover:text-slate-600 transition-colors shrink-0">
            <XIcon />
          </button>
        </div>

        {/* Info */}
        <div className="flex items-start gap-3 p-4 bg-white rounded-xl shadow-lg border border-slate-100 max-w-sm">
          <span className="text-blue-500 mt-0.5"><BellIcon /></span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900">New message</p>
            <p className="text-sm text-slate-500 mt-0.5">Your property manager sent a maintenance update.</p>
          </div>
          <button className="text-slate-400 hover:text-slate-600 transition-colors shrink-0">
            <XIcon />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Full-width Banner Toasts</h3>
        <div className="w-full flex items-center gap-3 px-4 py-3 bg-green-600 text-white rounded-lg">
          <CheckCircle />
          <span className="text-sm font-medium flex-1">Application submitted! We&apos;ll review and respond within 24 hours.</span>
          <button className="text-green-200 hover:text-white transition-colors"><XIcon /></button>
        </div>
        <div className="w-full flex items-center gap-3 px-4 py-3 bg-red-600 text-white rounded-lg">
          <XCircle />
          <span className="text-sm font-medium flex-1">Session expired. Please log in again to continue.</span>
          <button className="text-red-200 hover:text-white transition-colors"><XIcon /></button>
        </div>
      </div>
    </section>
  )
}
