import type { Theme } from "./bestrenter"

export const bestRenterMTheme: Theme = {
  name: "Best Renter M",
  companyName: "Best Renter",
  logoUrl: "/logo-bestrenter.png",
  favicon: "/favicon.ico",
  colors: {
    // primary blue from design handoff — brand anchor
    primary: "#1877FF",
    primaryFg: "#ffffff",
    // secondary teal for secondary operations
    secondary: "#0d9488",
    secondaryFg: "#ffffff",
    // warm amber accent for highlights
    accent: "#f59e0b",
    // light background
    background: "#F9FAFB",
    // white surface for cards and panels
    surface: "#ffffff",
    // subtle border colors
    border: "#D1D5DB",
    // primary text color
    textBase: "#111827",
    // muted text for secondary content
    textMuted: "#6B7280",
    // semantic status colors
    danger: "#EF4444",
    success: "#10B981",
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
