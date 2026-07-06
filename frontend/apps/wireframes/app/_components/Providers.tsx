"use client"

import { ThemeProvider } from "../style-guide/ThemeContext"

export function Providers({ children }: { children: React.ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>
}
