"use client"

import Link from "next/link"
import { useState } from "react"
import { ThemeProvider, useTheme } from "./ThemeContext"
import { themes } from "./themes/bestrenter"
import { ThemeIcon, type IconName } from "./icons"

import BrandIconography from "./sections/BrandIconography"
import ColorsTypography from "./sections/ColorsTypography"
import ButtonStates from "./sections/ButtonStates"
import BadgesTags from "./sections/BadgesTags"
import AvatarVariants from "./sections/AvatarVariants"
import FormElements from "./sections/FormElements"
import FormWithErrors from "./sections/FormWithErrors"
import Tooltips from "./sections/Tooltips"
import InlineAlerts from "./sections/InlineAlerts"
import ToastBanners from "./sections/ToastBanners"
import ModalDialog from "./sections/ModalDialog"
import Breadcrumbs from "./sections/Breadcrumbs"
import StatsSection from "./sections/StatsSection"
import HeroSection from "./sections/HeroSection"
import FeatureSelection from "./sections/FeatureSelection"
import CallToAction from "./sections/CallToAction"
import AgentContactCard from "./sections/AgentContactCard"
import AmenityIconGrid from "./sections/AmenityIconGrid"
import TestimonialCards from "./sections/TestimonialCards"
import FilterBar from "./sections/FilterBar"
import PropertyListing from "./sections/PropertyListing"
import PropertyDetail from "./sections/PropertyDetail"
import PaginationControls from "./sections/PaginationControls"
import EmptyState from "./sections/EmptyState"
import SkeletonLoading from "./sections/SkeletonLoading"
import ImageNotFound from "./sections/ImageNotFound"
import ApplicationStepper from "./sections/ApplicationStepper"
import DataTable from "./sections/DataTable"
import FooterSection from "./sections/FooterSection"

type View = "list" | "gallery" | "map"

const navItems: { label: string; icon: IconName; active: boolean }[] = [
  { label: "Dashboard", icon: "dashboard", active: false },
  { label: "Properties", icon: "properties", active: true },
  { label: "Applications", icon: "applications", active: false },
  { label: "Maintenance", icon: "maintenance", active: false },
  { label: "Messages", icon: "messages", active: false },
  { label: "Settings", icon: "settings", active: false },
]

function TopNav({ onMenuClick }: { onMenuClick: () => void }) {
  const { themeName, setThemeName, theme } = useTheme()

  return (
    <header
      className="h-16 flex items-center px-4 md:px-6 gap-4 shrink-0 sticky top-0 z-20 border-b transition-colors duration-200"
      style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
    >
      {/* Hamburger — mobile only */}
      <button
        type="button"
        onClick={onMenuClick}
        className="md:hidden p-1 -ml-1 shrink-0"
        style={{ color: "var(--color-text-base)" }}
        aria-label="Open navigation"
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Logo */}
      <div className="flex items-center gap-2 md:w-56 shrink-0">
        {(theme.logoIconUrl || theme.logoUrl) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={theme.logoIconUrl ?? theme.logoUrl} alt={theme.companyName} className="h-9 w-auto" />
        )}
        <span className="font-bold text-lg" style={{ color: "var(--color-text-base)" }}>{theme.companyName}</span>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-md">
        <div
          className="flex items-center gap-2 rounded-lg px-3 py-2 transition-colors duration-200"
          style={{ background: "var(--color-background)" }}
        >
          <svg className="h-4 w-4 shrink-0" style={{ color: "var(--color-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search properties, tenants, documents..."
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: "var(--color-text-base)" }}
          />
        </div>
      </div>

      <div className="flex items-center gap-3 ml-auto">
        {/* Notification bell */}
        <button className="relative p-2 rounded-lg transition-colors" style={{ color: "var(--color-text-muted)" }}>
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-red-500 rounded-full" />
        </button>

        {/* Avatar */}
        <div
          className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold cursor-pointer transition-colors duration-200"
          style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
        >
          JD
        </div>

        {/* Style picker */}
        <div
          className="flex items-center gap-2 border rounded-lg px-2 py-1.5 transition-colors duration-200"
          style={{ borderColor: "var(--color-border)" }}
        >
          <svg className="h-4 w-4" style={{ color: "var(--color-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
          </svg>
          <select
            value={themeName}
            onChange={(e) => setThemeName(e.target.value)}
            className="text-xs outline-none bg-transparent cursor-pointer"
            style={{ color: "var(--color-text-base)" }}
          >
            {Object.keys(themes).map((key) => (
              <option key={key} value={key}>{themes[key].name}</option>
            ))}
          </select>
        </div>
      </div>
    </header>
  )
}

function LeftNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 w-56 shrink-0 flex flex-col h-full border-r transition-transform duration-200 md:static md:translate-x-0 ${
        open ? "translate-x-0" : "-translate-x-full"
      }`}
      style={{ background: "var(--color-nav-bg)", borderColor: "var(--color-nav-border)" }}
    >
      <div className="md:hidden flex justify-end px-3 pt-3">
        <button
          type="button"
          onClick={onClose}
          className="text-lg leading-none"
          style={{ color: "var(--color-nav-fg-muted)" }}
          aria-label="Close navigation"
        >
          ✕
        </button>
      </div>
      <nav className="flex-1 py-4 px-3 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.label}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors"
            style={item.active
              ? { background: "var(--color-nav-active-bg)", color: "var(--color-nav-active-fg)", borderRadius: "var(--radius-nav-item)" }
              : { color: "var(--color-nav-fg-muted)", borderRadius: "var(--radius-nav-item)" }
            }
          >
            <span className="text-base"><ThemeIcon name={item.icon} /></span>
            {item.label}
          </button>
        ))}
      </nav>
      <div className="p-3 border-t" style={{ borderColor: "var(--color-nav-border)" }}>
        <Link href="/" className="block px-3 py-1.5 mb-1 text-xs hover:underline" style={{ color: "var(--color-nav-fg-muted)" }}>
          ← Wireframes Home
        </Link>
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer">
          <div
            className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
            style={{ background: "var(--color-secondary)", color: "var(--color-secondary-fg)" }}
          >SR</div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: "var(--color-nav-fg)" }}>Sarah R.</p>
            <p className="text-xs truncate" style={{ color: "var(--color-nav-fg-muted)" }}>Property Manager</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

function Divider({ label }: { label: string }) {
  return (
    <div className="px-8 pt-4 pb-2">
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px" style={{ background: "var(--color-border)" }} />
        <span className="text-xs font-bold uppercase tracking-widest whitespace-nowrap" style={{ color: "var(--color-text-muted)" }}>{label}</span>
        <div className="flex-1 h-px" style={{ background: "var(--color-border)" }} />
      </div>
    </div>
  )
}

function StyleGuideContent() {
  const [view, setView] = useState<View>("gallery")
  const [navOpen, setNavOpen] = useState(false)
  const { theme } = useTheme()

  return (
    <div className="flex h-screen overflow-hidden transition-colors duration-200" style={{ background: "var(--color-background)" }}>
      {/* Backdrop — mobile only, when the drawer is open */}
      {navOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setNavOpen(false)}
          aria-hidden
        />
      )}
      <LeftNav open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="flex-1 flex flex-col min-h-0">
        <TopNav onMenuClick={() => setNavOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          <Divider label="Hero" />
          <HeroSection />

          <Divider label="Foundations" />
          <BrandIconography />
          <ColorsTypography />

          <Divider label="Components" />
          <ButtonStates />
          <BadgesTags />
          <AvatarVariants />
          <Tooltips />

          <Divider label="Forms" />
          <FormElements />
          <FormWithErrors />

          <Divider label="Feedback" />
          <InlineAlerts />
          <ToastBanners />
          <ModalDialog />

          <Divider label="Navigation" />
          <Breadcrumbs />

          <Divider label="Content Sections" />
          <StatsSection />
          <FeatureSelection />
          <CallToAction />
          <AgentContactCard />
          <AmenityIconGrid />
          <TestimonialCards />

          <Divider label="Property Listings" />
          <FilterBar view={view} onViewChange={setView} />
          <PropertyListing view={view} />
          <PaginationControls />

          <Divider label="Property Detail" />
          <PropertyDetail />

          <Divider label="Empty & Loading States" />
          <EmptyState />
          <SkeletonLoading />
          <ImageNotFound />

          <Divider label="Data & Process" />
          <ApplicationStepper />
          <DataTable />

          <FooterSection companyName={theme.companyName} />
        </main>
      </div>
    </div>
  )
}

export default function StyleGuidePage() {
  return (
    <ThemeProvider>
      <StyleGuideContent />
    </ThemeProvider>
  )
}
