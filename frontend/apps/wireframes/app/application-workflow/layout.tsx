"use client"

import { usePathname } from "next/navigation"
import WireframesToolbar from "../_components/WireframesToolbar"

const TOOLBAR_EXCLUDED = ["/application-workflow", "/application-workflow/flow"]

export default function ApplicationWorkflowLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const showToolbar = !TOOLBAR_EXCLUDED.includes(pathname)

  return (
    <>
      {children}
      {showToolbar && <WireframesToolbar />}
    </>
  )
}
