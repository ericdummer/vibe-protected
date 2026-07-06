"use client"

import { usePathname } from "next/navigation"
import WireframesToolbar from "../_components/WireframesToolbar"

const TOOLBAR_EXCLUDED = ["/pm-dashboard", "/pm-dashboard/flow"]

export default function PmDashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const showToolbar = !TOOLBAR_EXCLUDED.includes(pathname)

  return (
    <>
      {children}
      {showToolbar && <WireframesToolbar />}
    </>
  )
}
