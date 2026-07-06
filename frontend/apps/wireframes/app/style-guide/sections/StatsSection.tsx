const stats = [
  { label: "Total Units", value: "248", change: "+12", changeLabel: "this quarter", up: true },
  { label: "Occupancy Rate", value: "94%", change: "+2.1%", changeLabel: "vs last month", up: true },
  { label: "Avg Monthly Rent", value: "$2,850", change: "+$120", changeLabel: "vs last year", up: true },
  { label: "Open Tickets", value: "12", change: "-4", changeLabel: "vs last week", up: false },
]

function TrendUp() {
  return (
    <svg className="h-4 w-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
    </svg>
  )
}

function TrendDown() {
  return (
    <svg className="h-4 w-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 17H5m8 0V9m0 8l8-8-4 4-6-6" />
    </svg>
  )
}

export default function StatsSection() {
  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Stats Section</h2>

      <div className="grid grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <p className="text-sm font-medium text-slate-500">{stat.label}</p>
            <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
            <div className="flex items-center gap-1.5">
              {stat.up ? <TrendUp /> : <TrendDown />}
              <span className={`text-sm font-medium ${stat.up ? "text-green-600" : "text-red-600"}`}>
                {stat.change}
              </span>
              <span className="text-sm text-slate-400">{stat.changeLabel}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4 pt-2">
        <div className="bg-blue-600 rounded-xl p-5 text-white space-y-2">
          <p className="text-sm font-medium text-blue-200">Applications Pending</p>
          <p className="text-3xl font-bold">36</p>
          <p className="text-sm text-blue-200">Requires review this week</p>
        </div>
        <div className="bg-teal-600 rounded-xl p-5 text-white space-y-2">
          <p className="text-sm font-medium text-teal-200">Leases Expiring</p>
          <p className="text-3xl font-bold">8</p>
          <p className="text-sm text-teal-200">In the next 60 days</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-5 text-white space-y-2">
          <p className="text-sm font-medium text-slate-400">Revenue MTD</p>
          <p className="text-3xl font-bold">$708K</p>
          <p className="text-sm text-slate-400">On track for $850K target</p>
        </div>
      </div>
    </section>
  )
}
