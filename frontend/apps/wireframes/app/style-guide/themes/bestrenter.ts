export interface Theme {
  name: string
  companyName: string
  logoUrl: string
  /** Small square logo without wordmark — used for compact contexts (top nav, favicon). */
  logoIconUrl?: string
  favicon: string
  /** Key into the iconSets registry in style-guide/icons.tsx. Defaults to "default". */
  iconSet?: string
  /** Left-nav rail overrides. Omit to inherit surface/text/primary tokens (current look). */
  nav?: {
    bg: string
    fg: string
    fgMuted: string
    activeBg: string
    activeFg: string
    border: string
    itemRadius: string
  }
  colors: {
    primary: string
    primaryFg: string
    secondary: string
    secondaryFg: string
    accent: string
    background: string
    surface: string
    border: string
    textBase: string
    textMuted: string
    danger: string
    success: string
  }
  fonts: {
    sans: string
    heading: string
  }
  radius: {
    sm: string
    md: string
    lg: string
    full: string
  }
}

export const bestRenterTheme: Theme = {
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

import { bestRenterDarkTheme } from "./bestrenterdark"
import { bestRenterMTheme } from "./bestrenterm"
import { blueBayouxTheme } from "./bluebayoux"
import { hunterHomesTheme } from "./hunterhomes"
import { hunterHomesDarkTheme } from "./hunterhomesdark"

export const themes: Record<string, Theme> = {
  bestrenter: bestRenterTheme,
  "bestrenter-m": bestRenterMTheme,
  "bestrenter-dark": bestRenterDarkTheme,
  "blue-bayoux": blueBayouxTheme,
  "hunter-homes": hunterHomesTheme,
  "hunter-homes-dark": hunterHomesDarkTheme,
}
