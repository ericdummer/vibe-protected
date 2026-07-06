import type { Theme } from "./bestrenter"

// Colors sampled from the approved Best Renter PM dashboard reference.
// Named after the left-nav color #405c74 — nearest classic color name: Blue Bayoux.
export const blueBayouxTheme: Theme = {
  name: "Blue Bayoux",
  companyName: "Best Renter",
  logoUrl: "/logo-bluebayoux.png",
  logoIconUrl: "/logo-bluebayoux-icon.png",
  favicon: "/logo-bluebayoux-icon.png",
  iconSet: "duotone",
  nav: {
    bg: "#405c74", // the rail itself is the namesake color
    fg: "#ffffff",
    fgMuted: "#e8eef4",
    activeBg: "#ffffff", // white pill with dark text, per the reference
    activeFg: "#405c74",
    border: "#39556b",
    itemRadius: "9999px",
  },
  colors: {
    primary: "#405c74", // Blue Bayoux — left nav
    primaryFg: "#ffffff",
    secondary: "#a377d0", // to-do list header purple
    secondaryFg: "#ffffff",
    accent: "#0374ff", // bright logo blue
    background: "#f4f8fc", // dashboard main background
    surface: "#ffffff", // cards
    border: "#d8e0ea",
    textBase: "#1f2a37",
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
