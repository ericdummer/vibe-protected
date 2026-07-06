"use client"

import { usePathname } from "next/navigation"
import WireframesToolbar from "../_components/WireframesToolbar"

const TOOLBAR_EXCLUDED = ["/rent-collection", "/rent-collection/flow"]

export default function RentCollectionLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const showToolbar = !TOOLBAR_EXCLUDED.includes(pathname)

  return (
    <>
      {children}
      {showToolbar && <WireframesToolbar />}
    </>
  )
}
