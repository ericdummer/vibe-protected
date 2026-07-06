const steps = [
  { id: 1, label: "Personal Info", description: "Name, contact, ID" },
  { id: 2, label: "Documents", description: "Income, references" },
  { id: 3, label: "Review", description: "Check your details" },
  { id: 4, label: "Submit", description: "Sign & pay fee" },
]

const ACTIVE_STEP = 2

function CheckIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  )
}

export default function ApplicationStepper() {
  return (
    <section className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Application Status Stepper</h2>

      <div className="bg-white border border-slate-200 rounded-xl p-8">
        <div className="flex items-start">
          {steps.map((step, index) => (
            <div key={step.id} className="flex-1 flex items-start">
              <div className="flex flex-col items-center w-full">
                <div className="flex items-center w-full">
                  {/* Left connector */}
                  <div className={`flex-1 h-0.5 ${index === 0 ? "invisible" : step.id <= ACTIVE_STEP ? "bg-blue-600" : "bg-slate-200"}`} />
                  {/* Step circle */}
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 text-sm font-semibold transition-colors ${
                    step.id < ACTIVE_STEP
                      ? "bg-blue-600 text-white"
                      : step.id === ACTIVE_STEP
                      ? "bg-blue-600 text-white ring-4 ring-blue-100"
                      : "bg-slate-100 text-slate-400 border-2 border-slate-200"
                  }`}>
                    {step.id < ACTIVE_STEP ? <CheckIcon /> : step.id}
                  </div>
                  {/* Right connector */}
                  <div className={`flex-1 h-0.5 ${index === steps.length - 1 ? "invisible" : step.id < ACTIVE_STEP ? "bg-blue-600" : "bg-slate-200"}`} />
                </div>
                <div className="mt-3 text-center px-2">
                  <p className={`text-sm font-semibold ${step.id === ACTIVE_STEP ? "text-blue-600" : step.id < ACTIVE_STEP ? "text-slate-700" : "text-slate-400"}`}>
                    {step.label}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{step.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 p-5 bg-blue-50 rounded-xl border border-blue-100 space-y-3">
          <h3 className="font-semibold text-slate-900">Step 2: Upload Documents</h3>
          <p className="text-sm text-slate-600">Please upload the following to complete your application:</p>
          <ul className="space-y-2">
            {[
              { label: "Proof of income (last 2 pay stubs)", done: true },
              { label: "Government-issued photo ID", done: true },
              { label: "Previous landlord reference letter", done: false },
              { label: "Bank statement (last 3 months)", done: false },
            ].map((item) => (
              <li key={item.label} className="flex items-center gap-2 text-sm">
                <div className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 ${item.done ? "bg-green-500" : "border-2 border-slate-300"}`}>
                  {item.done && (
                    <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span className={item.done ? "text-slate-400 line-through" : "text-slate-700"}>{item.label}</span>
              </li>
            ))}
          </ul>
          <div className="flex gap-3 pt-2">
            <button className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-white transition-colors">
              Save &amp; exit
            </button>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
              Continue to Review
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
