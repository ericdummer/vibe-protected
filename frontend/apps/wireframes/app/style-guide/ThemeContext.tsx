"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { themes, type Theme } from "./themes/bestrenter"

interface ThemeContextValue {
  themeName: string
  theme: Theme
  setThemeName: (name: string) => void
}

const ThemeContext = createContext<ThemeContextValue>({
  themeName: "bestrenter",
  theme: themes.bestrenter,
  setThemeName: () => {},
})

function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.style.setProperty("--color-primary", theme.colors.primary)
  root.style.setProperty("--color-primary-fg", theme.colors.primaryFg)
  root.style.setProperty("--color-secondary", theme.colors.secondary)
  root.style.setProperty("--color-secondary-fg", theme.colors.secondaryFg)
  root.style.setProperty("--color-accent", theme.colors.accent)
  root.style.setProperty("--color-background", theme.colors.background)
  root.style.setProperty("--color-surface", theme.colors.surface)
  root.style.setProperty("--color-border", theme.colors.border)
  root.style.setProperty("--color-text-base", theme.colors.textBase)
  root.style.setProperty("--color-text-muted", theme.colors.textMuted)
  root.style.setProperty("--color-danger", theme.colors.danger)
  root.style.setProperty("--color-success", theme.colors.success)
  root.style.setProperty("--font-sans", theme.fonts.sans)
  root.style.setProperty("--font-heading", theme.fonts.heading)
  root.style.setProperty("--radius-sm", theme.radius.sm)
  root.style.setProperty("--radius-md", theme.radius.md)
  root.style.setProperty("--radius-lg", theme.radius.lg)
  root.style.setProperty("--radius-full", theme.radius.full)

  root.style.setProperty("--color-nav-bg", theme.nav?.bg ?? theme.colors.surface)
  root.style.setProperty("--color-nav-fg", theme.nav?.fg ?? theme.colors.textBase)
  root.style.setProperty("--color-nav-fg-muted", theme.nav?.fgMuted ?? theme.colors.textMuted)
  root.style.setProperty("--color-nav-active-bg", theme.nav?.activeBg ?? theme.colors.primary)
  root.style.setProperty("--color-nav-active-fg", theme.nav?.activeFg ?? theme.colors.primaryFg)
  root.style.setProperty("--color-nav-border", theme.nav?.border ?? theme.colors.border)
  root.style.setProperty("--radius-nav-item", theme.nav?.itemRadius ?? "0.5rem")

  let link = document.querySelector<HTMLLinkElement>("link[rel='icon']")
  if (!link) {
    link = document.createElement("link")
    link.rel = "icon"
    document.head.appendChild(link)
  }
  link.href = theme.favicon
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeName, setThemeNameState] = useState("bestrenter")
  const theme = themes[themeName] ?? themes.bestrenter

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  function setThemeName(name: string) {
    if (themes[name]) setThemeNameState(name)
  }

  return (
    <ThemeContext.Provider value={{ themeName, theme, setThemeName }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
