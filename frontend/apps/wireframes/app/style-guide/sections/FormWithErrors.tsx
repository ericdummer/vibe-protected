function ErrorIcon() {
  return (
    <svg className="h-4 w-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  )
}

export default function FormWithErrors() {
  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Form with Validation Errors</h2>

      <div className="border border-red-200 bg-red-50 rounded-lg p-4 flex gap-3">
        <ErrorIcon />
        <div>
          <p className="text-sm font-semibold text-red-800">Please fix the following errors before submitting</p>
          <ul className="mt-1 list-disc list-inside text-sm text-red-700 space-y-0.5">
            <li>Email address is invalid</li>
            <li>Monthly income must be a number</li>
            <li>You must agree to the terms of service</li>
          </ul>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 bg-white border border-slate-200 rounded-xl p-6">
        <div className="space-y-5">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              defaultValue="Jane"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Email Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="email"
                defaultValue="not-an-email"
                className="w-full px-3 py-2 pr-9 border-2 border-red-400 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-400 bg-red-50"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                <ErrorIcon />
              </span>
            </div>
            <p className="text-xs text-red-600 flex items-center gap-1">
              <ErrorIcon /> Please enter a valid email address.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Monthly Income <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                defaultValue="five thousand dollars"
                className="w-full px-3 py-2 pr-9 border-2 border-red-400 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-400 bg-red-50"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                <ErrorIcon />
              </span>
            </div>
            <p className="text-xs text-red-600">Must be a number (e.g., 5000).</p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Phone Number</label>
            <input
              type="tel"
              defaultValue="(617) 555-0192"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-green-600 flex items-center gap-1">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Looks good!
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Unit Type <span className="text-red-500">*</span>
            </label>
            <select className="w-full px-3 py-2 border-2 border-red-400 rounded-lg text-sm bg-red-50 text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-400">
              <option value="">Select unit type...</option>
            </select>
            <p className="text-xs text-red-600">Please select a unit type.</p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Notes</label>
            <textarea
              rows={4}
              defaultValue=""
              placeholder="Any special requests or notes..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
            <p className="text-xs text-slate-400">0 / 500 characters</p>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-red-400 ring-2 ring-red-400 text-blue-600 focus:ring-blue-500" />
              <span className="text-sm text-slate-700">
                I agree to the{" "}
                <a href="#" className="text-blue-600 underline">Terms of Service</a>{" "}
                and{" "}
                <a href="#" className="text-blue-600 underline">Privacy Policy</a>
              </span>
            </label>
            <p className="text-xs text-red-600 pl-7">You must agree to the terms to continue.</p>
          </div>

          <div className="pt-2">
            <button className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
              Submit Application
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
