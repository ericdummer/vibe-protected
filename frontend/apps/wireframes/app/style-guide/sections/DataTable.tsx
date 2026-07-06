function SortIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
  )
}

const payments = [
  { date: "Jun 1, 2025", description: "Monthly rent — Unit 2A", amount: "$2,850", status: "paid", receipt: true },
  { date: "May 1, 2025", description: "Monthly rent — Unit 2A", amount: "$2,850", status: "paid", receipt: true },
  { date: "Apr 1, 2025", description: "Monthly rent — Unit 2A", amount: "$2,850", status: "paid", receipt: true },
  { date: "Mar 15, 2025", description: "Late fee", amount: "$75", status: "paid", receipt: true },
  { date: "Mar 1, 2025", description: "Monthly rent — Unit 2A", amount: "$2,850", status: "failed", receipt: false },
  { date: "Feb 1, 2025", description: "Monthly rent — Unit 2A", amount: "$2,850", status: "paid", receipt: true },
]

const statusStyles: Record<string, string> = {
  paid: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  pending: "bg-amber-100 text-amber-800",
}

export default function DataTable() {
  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Data Table</h2>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="font-semibold text-slate-900">Payment History</h3>
          <button className="flex items-center gap-2 text-sm text-slate-600 border border-slate-300 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors">
            <DownloadIcon /> Export CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <button className="flex items-center gap-1 hover:text-slate-700 transition-colors">
                    Date <SortIcon />
                  </button>
                </th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Description</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <button className="flex items-center gap-1 hover:text-slate-700 transition-colors">
                    Amount <SortIcon />
                  </button>
                </th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((payment, i) => (
                <tr key={i} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{payment.date}</td>
                  <td className="px-5 py-3.5 text-slate-800">{payment.description}</td>
                  <td className="px-5 py-3.5 font-medium text-slate-900 whitespace-nowrap">{payment.amount}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusStyles[payment.status]}`}>
                      {payment.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    {payment.receipt ? (
                      <a href="#" className="flex items-center gap-1 text-blue-600 hover:text-blue-700 transition-colors text-sm">
                        <DownloadIcon /> PDF
                      </a>
                    ) : (
                      <span className="text-slate-400 text-sm">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-200 bg-slate-50">
          <p className="text-sm text-slate-500">Showing 6 of 18 payments</p>
          <div className="flex items-center gap-2">
            <button className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg text-slate-600 hover:bg-white transition-colors">
              Previous
            </button>
            <button className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg text-slate-600 hover:bg-white transition-colors">
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
