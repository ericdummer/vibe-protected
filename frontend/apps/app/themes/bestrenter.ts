export const bestRenterTheme = {
  name: "Best Renter",
  companyName: "Best Renter",
  logoUrl: "/logo-bestrenter.png",
  favicon: "/favicon.ico",
  colors: {
    primary: "#2563eb",
    primaryFg: "#ffffff",
    secondary: "#0d9488",
    secondaryFg: "#ffffff",
    accent: "#f59e0b",
    background: "#ffffff",
    surface: "#f8fafc",
    border: "#e2e8f0",
    textBase: "#171717",
    textMuted: "#64748b",
    danger: "#dc2626",
    success: "#16a34a",
  },
  fonts: {
    sans: "var(--font-geist-sans), sans-serif",
    heading: "var(--font-geist-sans), sans-serif",
  },
  radius: {
    sm: "0.25rem",
    md: "0.5rem",
    lg: "1rem",
    full: "9999px",
  },
}

export type Theme = typeof bestRenterTheme

import { bestRenterDarkTheme } from "./bestrenterdark"
import { bestRenterMTheme } from "./bestrenterm"
import { hunterHomesTheme } from "./hunterhomes"
import { hunterHomesDarkTheme } from "./hunterhomesdark"

export const themes: Record<string, Theme> = {
  bestrenter: bestRenterTheme,
  "bestrenter-m": bestRenterMTheme,
  "bestrenter-dark": bestRenterDarkTheme,
  "hunter-homes": hunterHomesTheme,
  "hunter-homes-dark": hunterHomesDarkTheme,
}
