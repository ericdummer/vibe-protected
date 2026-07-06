"use client"

import { useTheme } from "./ThemeContext"

export type IconName =
  | "dashboard"
  | "home"
  | "properties"
  | "tenants"
  | "applications"
  | "maintenance"
  | "messages"
  | "financials"
  | "leasing"
  | "crm"
  | "mls"
  | "reports"
  | "settings"
  | "logout"

export type IconSet = Record<IconName, React.ReactNode>

export const ICON_NAMES: IconName[] = [
  "dashboard",
  "home",
  "properties",
  "tenants",
  "applications",
  "maintenance",
  "messages",
  "financials",
  "leasing",
  "crm",
  "mls",
  "reports",
  "settings",
  "logout",
]

// The emoji set the style guide has always used — remains the default for all themes.
const defaultIcons: IconSet = {
  dashboard: <span>⊞</span>,
  home: <span>🏡</span>,
  properties: <span>🏠</span>,
  tenants: <span>👥</span>,
  applications: <span>📋</span>,
  maintenance: <span>🔧</span>,
  messages: <span>💬</span>,
  financials: <span>💵</span>,
  leasing: <span>🤝</span>,
  crm: <span>🎧</span>,
  mls: <span>📑</span>,
  reports: <span>📊</span>,
  settings: <span>⚙️</span>,
  logout: <span>🚪</span>,
}

function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {children}
    </svg>
  )
}

// Colorful duotone set modeled on the approved Best Renter PM dashboard nav icons.
// Fills are tints sampled from the reference image — chosen to read on the dark
// Blue Bayoux nav rail as well as on white surfaces.
const duotoneIcons: IconSet = {
  dashboard: (
    <Svg>
      <rect x="3" y="3" width="8" height="8" rx="1.5" fill="#73a9f9" />
      <rect x="13" y="3" width="8" height="8" rx="1.5" fill="#a8c8fb" />
      <rect x="3" y="13" width="8" height="8" rx="1.5" fill="#a8c8fb" />
      <rect x="13" y="13" width="8" height="8" rx="1.5" fill="#73a9f9" />
    </Svg>
  ),
  home: (
    <Svg>
      <path d="M12 3l9 8h-2.5v9.5h-4.5v-6h-4v6H5.5V11H3z" fill="#73a9f9" />
      <path d="M12 3l9 8H3z" fill="#a8c8fb" />
    </Svg>
  ),
  properties: (
    <Svg>
      <rect x="4" y="2.5" width="16" height="3" rx="0.5" fill="#9ce2d9" />
      <rect x="5.5" y="6" width="13" height="15.5" fill="#6ad0c3" />
      <rect x="8" y="8.5" width="3.2" height="3.2" fill="#fff" />
      <rect x="12.8" y="8.5" width="3.2" height="3.2" fill="#fff" />
      <rect x="8" y="14" width="3.2" height="3.2" fill="#fff" />
      <path d="M12.8 17.2V14h3.2v3.2h-1v-2.2h-1.2v2.2z" fill="#fff" />
    </Svg>
  ),
  tenants: (
    <Svg>
      <circle cx="9" cy="8" r="3.5" fill="#c5a5ec" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6z" fill="#c5a5ec" />
      <circle cx="16.5" cy="9" r="2.8" fill="#ddc9f5" />
      <path d="M13.8 20c.4-2.8 2.4-5 5-5 1.7 0 3.2 1 4.2 2.5.6 1 .3 2.5-1 2.5z" fill="#ddc9f5" />
    </Svg>
  ),
  applications: (
    <Svg>
      <rect x="5" y="4" width="14" height="17" rx="1.5" fill="#a8c8fb" />
      <rect x="9" y="2.5" width="6" height="3.5" rx="1" fill="#73a9f9" />
      <rect x="8" y="9.5" width="8" height="1.6" rx="0.8" fill="#fff" />
      <rect x="8" y="13" width="8" height="1.6" rx="0.8" fill="#fff" />
      <rect x="8" y="16.5" width="5" height="1.6" rx="0.8" fill="#fff" />
    </Svg>
  ),
  maintenance: (
    <Svg>
      <path
        d="M20.5 6.5a4.5 4.5 0 01-6 4.2L7 18.2a2 2 0 11-2.8-2.8l7.5-7.5a4.5 4.5 0 015.5-5.7l-2.6 2.6 2.1 2.1 2.6-2.6c.1.7.2 1.4.2 2.2z"
        fill="#fb8474"
      />
      <circle cx="6" cy="17.5" r="1.2" fill="#fed7d1" />
    </Svg>
  ),
  messages: (
    <Svg>
      <path d="M4 4h16a1.5 1.5 0 011.5 1.5v10A1.5 1.5 0 0120 17h-9l-4.5 4v-4H4a1.5 1.5 0 01-1.5-1.5v-10A1.5 1.5 0 014 4z" fill="#8cc7f0" />
      <circle cx="8.5" cy="10.5" r="1.3" fill="#fff" />
      <circle cx="12.5" cy="10.5" r="1.3" fill="#fff" />
      <circle cx="16.5" cy="10.5" r="1.3" fill="#fff" />
    </Svg>
  ),
  financials: (
    <Svg>
      <circle cx="12" cy="12" r="9.5" fill="#79ddc5" />
      <text x="12" y="16.8" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#fff" fontFamily="sans-serif">
        $
      </text>
    </Svg>
  ),
  leasing: (
    <Svg>
      <circle cx="8" cy="8" r="5" fill="#f6d09e" />
      <circle cx="8" cy="8" r="2" fill="#fff" />
      <path d="M11.5 11.5l2 2h2.5v2.5h2.5v2.5l1.5 1.5-1.8 1.8-8.5-8.5z" fill="#f6d09e" />
    </Svg>
  ),
  crm: (
    <Svg>
      <path d="M4 13a8 8 0 0116 0" stroke="#9bafef" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="3" y="12.5" width="4" height="6.5" rx="2" fill="#9bafef" />
      <rect x="17" y="12.5" width="4" height="6.5" rx="2" fill="#9bafef" />
      <path d="M19 19a4 4 0 01-4 3h-2" stroke="#c3cff7" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  ),
  mls: (
    <Svg>
      <rect x="3" y="3" width="18" height="18" rx="3" fill="#f5a46c" />
      <circle cx="7.5" cy="8.5" r="1.2" fill="#fff" />
      <circle cx="7.5" cy="12" r="1.2" fill="#fff" />
      <circle cx="7.5" cy="15.5" r="1.2" fill="#fff" />
      <rect x="10" y="7.7" width="7.5" height="1.6" rx="0.8" fill="#fff" />
      <rect x="10" y="11.2" width="7.5" height="1.6" rx="0.8" fill="#fff" />
      <rect x="10" y="14.7" width="7.5" height="1.6" rx="0.8" fill="#fff" />
    </Svg>
  ),
  reports: (
    <Svg>
      <rect x="3" y="3" width="18" height="18" rx="3" fill="#adb7c0" />
      <rect x="6.5" y="12" width="2.8" height="6" rx="0.8" fill="#405c74" />
      <rect x="10.6" y="8" width="2.8" height="10" rx="0.8" fill="#fff" />
      <rect x="14.7" y="10" width="2.8" height="8" rx="0.8" fill="#405c74" />
    </Svg>
  ),
  settings: (
    <Svg>
      <path
        d="M10.5 2.5h3l.5 2.6a7 7 0 012 1.2l2.5-.9 1.5 2.6-2 1.8a7 7 0 010 2.4l2 1.8-1.5 2.6-2.5-.9a7 7 0 01-2 1.2l-.5 2.6h-3l-.5-2.6a7 7 0 01-2-1.2l-2.5.9L4 13.9l2-1.8a7 7 0 010-2.4L4 8l1.5-2.6 2.5.9a7 7 0 012-1.2z"
        fill="#b6c6d3"
      />
      <circle cx="12" cy="11.9" r="3" fill="#fff" />
    </Svg>
  ),
  logout: (
    <Svg>
      <path d="M10 3H5.5A1.5 1.5 0 004 4.5v15A1.5 1.5 0 005.5 21H10v-2.5H6.5v-13H10z" fill="#b6c6d3" />
      <path d="M14.5 6.5L20 12l-5.5 5.5v-3.5H9v-4h5.5z" fill="#73a9f9" />
    </Svg>
  ),
}

export const iconSets: Record<string, IconSet> = {
  default: defaultIcons,
  duotone: duotoneIcons,
}

/** Renders the named icon from the active theme's icon set (falls back to the default set). */
export function ThemeIcon({ name }: { name: IconName }) {
  const { theme } = useTheme()
  const set = iconSets[theme.iconSet ?? "default"] ?? iconSets.default
  return <>{set[name]}</>
}
