export type Persona = "pm" | "resident" | "owner" | "vendor" | "internal"

export const PERSONA_META: Record<Persona, { label: string; color: string; bg: string }> = {
  pm:       { label: "PM",       color: "#1d4ed8", bg: "#dbeafe" },
  resident: { label: "Resident", color: "#0f766e", bg: "#ccfbf1" },
  owner:    { label: "Owner",    color: "#6d28d9", bg: "#ede9fe" },
  vendor:   { label: "Vendor",   color: "#c2410c", bg: "#ffedd5" },
  internal: { label: "Internal", color: "#334155", bg: "#e2e8f0" },
}

export const ALL_PERSONAS: Persona[] = ["pm", "resident", "owner", "vendor", "internal"]

export const flows = [
  {
    label: "Rental Application Flow",
    href: "/application-workflow",
    screensHref: "/application-workflow",
    description: "8-screen applicant intake — Apply → Submitted",
    persona: "resident" as Persona,
  },
  {
    label: "Rent Collection (Tenant)",
    href: "/rent-collection",
    screensHref: "/rent-collection",
    description: "3-screen tenant setup — Add Payment → Autopay → Done",
    persona: "resident" as Persona,
  },
  {
    label: "Rent Collection (PM)",
    href: "/pm-payment-dashboard",
    screensHref: "/pm-payment-dashboard",
    description: "Property manager view — tenant payment status overview",
    persona: "pm" as Persona,
  },
  {
    label: "PM Dashboard",
    href: "/pm-dashboard",
    screensHref: "/pm-dashboard",
    description: "1-screen PM home — KPI cards + renewals & vacancies to-do list",
    persona: "pm" as Persona,
  },
  {
    label: "Online Leases",
    href: "/online-leases",
    screensHref: "/online-leases",
    description: "7-screen PM flow — Source → Details → Tenant → Send → Dashboard + tenant signing",
    persona: "pm" as Persona,
  },
]
