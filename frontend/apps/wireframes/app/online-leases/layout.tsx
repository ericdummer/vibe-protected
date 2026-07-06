"use client"

import { usePathname } from "next/navigation"
import WireframesToolbar from "../_components/WireframesToolbar"

const TOOLBAR_EXCLUDED = ["/online-leases", "/online-leases/flow"]

export default function OnlineLeasesLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const showToolbar = !TOOLBAR_EXCLUDED.includes(pathname)

  return (
    <>
      {children}
      {showToolbar && <WireframesToolbar />}
    </>
  )
}
