function InfoIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function WarningIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  )
}

function ErrorIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

const alerts = [
  {
    type: "info",
    icon: <InfoIcon />,
    iconColor: "text-blue-500",
    bg: "bg-blue-50",
    border: "border-blue-200",
    title: "Heads up",
    message: "Your lease renewal window opens in 30 days. You can review and sign your new lease online.",
    titleColor: "text-blue-800",
    messageColor: "text-blue-700",
  },
  {
    type: "success",
    icon: <CheckIcon />,
    iconColor: "text-green-500",
    bg: "bg-green-50",
    border: "border-green-200",
    title: "Payment received",
    message: "Your rent payment of $2,850 for June 2025 has been successfully processed.",
    titleColor: "text-green-800",
    messageColor: "text-green-700",
  },
  {
    type: "warning",
    icon: <WarningIcon />,
    iconColor: "text-amber-500",
    bg: "bg-amber-50",
    border: "border-amber-200",
    title: "Action required",
    message: "Your renters insurance policy expires in 14 days. Please upload a new certificate to remain compliant.",
    titleColor: "text-amber-800",
    messageColor: "text-amber-700",
  },
  {
    type: "error",
    icon: <ErrorIcon />,
    iconColor: "text-red-500",
    bg: "bg-red-50",
    border: "border-red-200",
    title: "Payment failed",
    message: "Your ACH payment was declined due to insufficient funds. Please update your payment method.",
    titleColor: "text-red-800",
    messageColor: "text-red-700",
  },
]

export default function InlineAlerts() {
  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Inline Alerts</h2>
      <div className="space-y-4">
        {alerts.map((alert) => (
          <div key={alert.type} className={`flex gap-3 p-4 rounded-lg border ${alert.bg} ${alert.border}`}>
            <span className={alert.iconColor}>{alert.icon}</span>
            <div>
              <p className={`text-sm font-semibold ${alert.titleColor}`}>{alert.title}</p>
              <p className={`text-sm mt-0.5 ${alert.messageColor}`}>{alert.message}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
