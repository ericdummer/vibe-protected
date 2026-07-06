import type { Theme } from "./bestrenter"

export const bestRenterDarkTheme: Theme = {
  name: "Best Renter Dark",
  companyName: "Best Renter",
  logoUrl: "/logo-bestrenter-dark.png",
  favicon: "/favicon.ico",
  colors: {
    // extracted from logo image background
    background: "#0f1624",
    // slightly lifted surface for cards/panels
    surface: "#162333",
    // subtle border visible on dark
    border: "#1e3050",
    // mid-point of the logo gradient — primary actions
    primary: "#5b8af5",
    primaryFg: "#ffffff",
    // sky-cyan from the top of the logo gradient — secondary actions
    secondary: "#22d3ee",
    secondaryFg: "#0f1624",
    // warm amber — contrasts the cool blue palette
    accent: "#f59e0b",
    // readable light text on dark
    textBase: "#e2e8f0",
    // muted slate for secondary text
    textMuted: "#64748b",
    // brighter variants so they read on dark backgrounds
    danger: "#f87171",
    success: "#4ade80",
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
