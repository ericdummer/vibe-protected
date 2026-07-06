/**
 * THEME_TEMPLATE.ts
 * 
 * Template for creating new themes in the Best Renter application.
 * 
 * Usage:
 * 1. Copy this file and rename to your-theme-name.ts
 * 2. Update the theme object with your colors and configuration
 * 3. Import and register in bestrenter.ts (main theme registry)
 * 4. Use in the app by selecting the theme from ThemeContext
 */

import type { Theme } from "./bestrenter"

export const yourThemeName: Theme = {
  // Display name for theme selector UI
  name: "Your Theme Name",
  
  // Company name (used in headers, login screens, etc.)
  companyName: "Company Name",
  
  // URL to logo image (full color version)
  logoUrl: "/logo-your-theme.png",
  
  // URL to favicon
  favicon: "/favicon.ico",

  colors: {
    // PRIMARY COLOR
    // Used for primary buttons, links, focus states, active navigation
    primary: "#2563eb",
    // Foreground color on primary backgrounds (usually white)
    primaryFg: "#ffffff",

    // SECONDARY COLOR
    // Used for secondary buttons, accents, alternative highlights
    secondary: "#0d9488",
    // Foreground color on secondary backgrounds
    secondaryFg: "#ffffff",

    // ACCENT COLOR
    // Used for highlights, badges, special attention elements
    accent: "#f59e0b",

    // BACKGROUND
    // Main app background color (usually white or very light)
    background: "#ffffff",

    // SURFACE
    // Card, panel, and raised element backgrounds (often slightly different from background)
    surface: "#f8fafc",

    // BORDER
    // Default border color for inputs, cards, dividers
    border: "#e2e8f0",

    // TEXT COLORS
    // Primary text color (highest contrast for readability)
    textBase: "#171717",
    // Secondary/muted text (lower contrast for less important content)
    textMuted: "#64748b",

    // STATUS COLORS
    // Error/danger state
    danger: "#dc2626",
    // Success state
    success: "#16a34a",
  },

  fonts: {
    // Sans-serif font stack (body text, general UI)
    sans: "var(--font-geist-sans), sans-serif",
    // Heading font stack (titles, large text)
    heading: "var(--font-geist-sans), sans-serif",
  },

  radius: {
    // Small border radius (badges, small buttons)
    sm: "0.25rem",
    // Medium border radius (standard buttons, inputs, cards)
    md: "0.5rem",
    // Large border radius (modals, large panels)
    lg: "1rem",
    // Full border radius (pill-shaped buttons)
    full: "9999px",
  },
}

// Don't modify below this line unless registering the theme
