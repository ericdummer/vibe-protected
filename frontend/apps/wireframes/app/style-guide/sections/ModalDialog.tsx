function XIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function AlertIcon() {
  return (
    <svg className="h-12 w-12 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg className="h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  )
}

export default function ModalDialog() {
  return (
    <section className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Modals &amp; Dialogs</h2>
      <p className="text-sm text-slate-500">Shown statically for style reference.</p>

      <div className="grid grid-cols-2 gap-8">
        {/* Confirm modal */}
        <div className="relative">
          <div className="absolute inset-0 bg-slate-900/20 rounded-xl" />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <AlertIcon />
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Confirm Application</h3>
                  <p className="text-sm text-slate-500 mt-0.5">Unit 2A · 142 Marlborough St</p>
                </div>
              </div>
              <button className="text-slate-400 hover:text-slate-600 transition-colors">
                <XIcon />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              You&apos;re about to submit an application for this unit. An application fee of $50 will be charged. This action cannot be undone.
            </p>
            <div className="bg-slate-50 rounded-lg p-3 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Monthly rent</span><span className="font-medium">$2,850</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Security deposit</span><span className="font-medium">$2,850</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Application fee</span><span className="font-medium">$50</span></div>
            </div>
            <div className="flex gap-3 pt-1">
              <button className="flex-1 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
                Cancel
              </button>
              <button className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
                Submit application
              </button>
            </div>
          </div>
        </div>

        {/* Destructive confirm */}
        <div className="relative">
          <div className="absolute inset-0 bg-slate-900/20 rounded-xl" />
          <div className="relative bg-white rounded-xl shadow-2xl p-6 border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <TrashIcon />
              <button className="text-slate-400 hover:text-slate-600 transition-colors">
                <XIcon />
              </button>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Delete this listing?</h3>
              <p className="text-sm text-slate-500 mt-1.5">
                This will permanently remove Unit 5B from your active listings and cancel any pending applications. This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-3 pt-1">
              <button className="flex-1 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
                Keep listing
              </button>
              <button className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors">
                Yes, delete
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width bottom sheet style */}
      <div className="relative border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-slate-900/20 absolute inset-0" />
        <div className="relative bg-white rounded-t-2xl mt-16 p-6 shadow-2xl border-t border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">Schedule a Tour</h3>
            <button className="text-slate-400 hover:text-slate-600 transition-colors"><XIcon /></button>
          </div>
          <p className="text-sm text-slate-500">Select a date and time to tour Unit 2A at 142 Marlborough St.</p>
          <div className="grid grid-cols-3 gap-2">
            {["Mon Jun 9", "Tue Jun 10", "Wed Jun 11"].map((d, i) => (
              <button key={d} className={`py-2 rounded-lg text-sm font-medium border transition-colors ${i === 1 ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-700 hover:border-blue-300"}`}>
                {d}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {["9:00 AM", "10:30 AM", "1:00 PM", "3:30 PM"].map((t, i) => (
              <button key={t} className={`py-2 rounded-lg text-xs font-medium border transition-colors ${i === 2 ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:border-blue-300"}`}>
                {t}
              </button>
            ))}
          </div>
          <button className="w-full py-3 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
            Confirm tour — Jun 10 at 1:00 PM
          </button>
        </div>
      </div>
    </section>
  )
}
