function CheckIcon() {
  return (
    <svg className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  )
}

const plans = [
  {
    name: "Basic",
    price: "$49",
    period: "/month",
    description: "Perfect for individual landlords managing a few units.",
    features: ["Up to 5 units", "Online rent collection", "Maintenance requests", "Basic reporting"],
    cta: "Start free trial",
    highlighted: false,
  },
  {
    name: "Professional",
    price: "$149",
    period: "/month",
    description: "The most popular choice for growing property managers.",
    features: ["Up to 50 units", "Everything in Basic", "Tenant screening", "Automated reminders", "Custom lease templates", "Priority support"],
    cta: "Start free trial",
    highlighted: true,
    badge: "Most Popular",
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "For large portfolios and management companies.",
    features: ["Unlimited units", "Everything in Pro", "Dedicated account manager", "API access", "Custom integrations", "SLA guarantees"],
    cta: "Contact sales",
    highlighted: false,
  },
]

export default function FeatureSelection() {
  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Feature / Plan Selection</h2>
      <div className="grid grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`rounded-2xl border-2 p-6 flex flex-col gap-6 relative ${
              plan.highlighted
                ? "border-blue-600 bg-blue-50 shadow-lg shadow-blue-100"
                : "border-slate-200 bg-white"
            }`}
          >
            {plan.badge && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-blue-600 text-white text-xs font-semibold rounded-full">
                {plan.badge}
              </span>
            )}
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
              <p className="text-slate-500 text-sm">{plan.description}</p>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-bold text-slate-900">{plan.price}</span>
              <span className="text-slate-500 text-sm">{plan.period}</span>
            </div>
            <ul className="space-y-2 flex-1">
              {plan.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-slate-700">
                  <CheckIcon />
                  {f}
                </li>
              ))}
            </ul>
            <button
              className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                plan.highlighted
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "border border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {plan.cta}
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-4 pt-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Selectable Option Cards</h3>
        <div className="grid grid-cols-3 gap-4">
          {["Studio", "1 Bedroom", "2 Bedrooms"].map((type, i) => (
            <div
              key={type}
              className={`rounded-xl border-2 p-4 cursor-pointer transition-all ${
                i === 1
                  ? "border-blue-600 bg-blue-50"
                  : "border-slate-200 bg-white hover:border-blue-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-800">{type}</span>
                <div className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                  i === 1 ? "border-blue-600 bg-blue-600" : "border-slate-300"
                }`}>
                  {i === 1 && <div className="h-2 w-2 rounded-full bg-white" />}
                </div>
              </div>
              <p className="text-sm text-slate-500 mt-1">From ${[1600, 2100, 2800][i]}/mo</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
