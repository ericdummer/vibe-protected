import type { Theme } from "./bestrenter"

export const hunterHomesTheme: Theme = {
  name: "Hunter Homes",
  companyName: "Hunter Homes",
  logoUrl: "/logo-hunterhomes.png",
  favicon: "/favicon.ico",
  colors: {
    primary:     "#c55e3c",   // Primary Warm — terracotta rust
    primaryFg:   "#ffffff",
    secondary:   "#c9a04a",   // Accent Gold
    secondaryFg: "#ffffff",
    accent:      "#c9a04a",
    background:  "#fffef6",   // Cream
    surface:     "#f5f0e8",   // warm off-white for cards
    border:      "#e8d9c5",   // warm beige border
    textBase:    "#231810",   // Warm Neutrals dark — deep charcoal
    textMuted:   "#9c8b7a",   // Warm-toned mid gray
    danger:      "#b84030",
    success:     "#4a7030",   // olive green
  },
  fonts: {
    sans:    "'Cormorant Garamond', Georgia, serif",
    heading: "'Cormorant Garamond', Georgia, serif",
  },
  radius: {
    sm:   "0.125rem",   // sharper — more formal/elegant than Best Renter
    md:   "0.25rem",
    lg:   "0.5rem",
    full: "9999px",
  },
}
