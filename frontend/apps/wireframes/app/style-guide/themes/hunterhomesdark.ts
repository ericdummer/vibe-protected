import type { Theme } from "./bestrenter"

export const hunterHomesDarkTheme: Theme = {
  name: "Hunter Homes Dark",
  companyName: "Hunter Homes",
  logoUrl: "/logo-hunterhomes-dark.png",
  favicon: "/favicon.ico",
  colors: {
    primary:     "#d4733d",   // lighter terracotta — readable on dark
    primaryFg:   "#ffffff",
    secondary:   "#d4a843",   // brighter gold
    secondaryFg: "#1e1610",
    accent:      "#d4a843",
    background:  "#1e1610",   // very dark warm brown
    surface:     "#2a1f18",   // lifted warm dark for cards
    border:      "#3d2e24",   // warm dark border
    textBase:    "#f5ede0",   // warm cream
    textMuted:   "#9c8b7a",   // same warm mid gray
    danger:      "#e05c3a",
    success:     "#6a9a40",   // brighter olive green
  },
  fonts: {
    sans:    "'Cormorant Garamond', Georgia, serif",
    heading: "'Cormorant Garamond', Georgia, serif",
  },
  radius: {
    sm:   "0.125rem",
    md:   "0.25rem",
    lg:   "0.5rem",
    full: "9999px",
  },
}
