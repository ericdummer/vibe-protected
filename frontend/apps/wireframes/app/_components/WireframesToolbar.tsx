"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTheme } from "../style-guide/ThemeContext"
import { themes } from "../style-guide/themes/bestrenter"
import { flows } from "../_lib/flows"

export default function WireframesToolbar() {
  const { themeName, setThemeName } = useTheme()
  const pathname = usePathname()

  // Link back to the flow diagram page for the current flow, or root if none matched
  const currentFlow = flows.find(f => pathname.startsWith(f.screensHref))
  const homeHref = currentFlow?.href ?? "/"

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full px-3 py-1.5 shadow-lg text-xs font-medium"
      style={{ background: "#111827", color: "#f9fafb" }}
    >
      <Link href={homeHref} className="opacity-70 hover:opacity-100 transition-opacity whitespace-nowrap">
        ⌂ Wireframes
      </Link>
      <span className="opacity-30">|</span>
      <select
        value={themeName}
        onChange={(e) => setThemeName(e.target.value)}
        className="bg-transparent outline-none cursor-pointer opacity-70 hover:opacity-100 transition-opacity"
        style={{ color: "#f9fafb" }}
      >
        {Object.keys(themes).map((name) => (
          <option key={name} value={name} style={{ background: "#111827", color: "#f9fafb" }}>
            {name}
          </option>
        ))}
      </select>
    </div>
  )
}
