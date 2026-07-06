"use client"

import { useState } from "react"

type View = "list" | "gallery" | "map"

function ListIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

function GridIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
    </svg>
  )
}

function MapIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
    </svg>
  )
}

interface FilterBarProps {
  view: View
  onViewChange: (v: View) => void
}

export default function FilterBar({ view, onViewChange }: FilterBarProps) {
  const [minPrice, setMinPrice] = useState(1000)
  const [maxPrice, setMaxPrice] = useState(5000)
  const [beds, setBeds] = useState("any")
  const [baths, setBaths] = useState("any")
  const [amenities, setAmenities] = useState<string[]>([])

  function toggleAmenity(a: string) {
    setAmenities((prev) => prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a])
  }

  return (
    <div className="bg-white border-b border-slate-200 px-6 py-4 space-y-4 sticky top-16 z-10 shadow-sm">
      <div className="flex items-center gap-4 flex-wrap">
        {/* View toggle */}
        <div className="flex border border-slate-200 rounded-lg overflow-hidden">
          {([
            { key: "list", icon: <ListIcon />, label: "List" },
            { key: "gallery", icon: <GridIcon />, label: "Gallery" },
            { key: "map", icon: <MapIcon />, label: "Map" },
          ] as const).map(({ key, icon, label }) => (
            <button
              key={key}
              onClick={() => onViewChange(key as View)}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${
                view === key
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {icon} {label}
            </button>
          ))}
        </div>

        {/* Price range */}
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-500 shrink-0">Price:</label>
          <select
            value={minPrice}
            onChange={(e) => setMinPrice(Number(e.target.value))}
            className="text-sm border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            {[500, 1000, 1500, 2000, 2500, 3000].map((p) => (
              <option key={p} value={p}>${p.toLocaleString()}</option>
            ))}
          </select>
          <span className="text-slate-400 text-sm">—</span>
          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="text-sm border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            {[2000, 3000, 4000, 5000, 7500, 10000].map((p) => (
              <option key={p} value={p}>${p.toLocaleString()}</option>
            ))}
          </select>
        </div>

        {/* Beds */}
        <select
          value={beds}
          onChange={(e) => setBeds(e.target.value)}
          className="text-sm border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="any">Any beds</option>
          <option value="studio">Studio</option>
          <option value="1">1 bed</option>
          <option value="2">2 beds</option>
          <option value="3">3+ beds</option>
        </select>

        {/* Baths */}
        <select
          value={baths}
          onChange={(e) => setBaths(e.target.value)}
          className="text-sm border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="any">Any baths</option>
          <option value="1">1 bath</option>
          <option value="2">2 baths</option>
          <option value="3">3+ baths</option>
        </select>

        {/* Amenities */}
        <div className="flex gap-2 flex-wrap">
          {["Pet-friendly", "Parking", "Gym", "Pool"].map((a) => (
            <button
              key={a}
              onClick={() => toggleAmenity(a)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                amenities.includes(a)
                  ? "bg-blue-100 border-blue-300 text-blue-700"
                  : "border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50"
              }`}
            >
              {a}
            </button>
          ))}
        </div>

        {/* Clear */}
        <button
          onClick={() => {
            setMinPrice(1000)
            setMaxPrice(5000)
            setBeds("any")
            setBaths("any")
            setAmenities([])
          }}
          className="text-sm text-blue-600 hover:text-blue-800 transition-colors ml-auto"
        >
          Clear filters
        </button>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          Showing <span className="font-medium text-slate-800">6</span> of <span className="font-medium text-slate-800">142</span> units in Boston
        </p>
        <select className="text-sm border border-slate-200 rounded-lg px-2 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
          <option>Sort: Best match</option>
          <option>Price: Low to high</option>
          <option>Price: High to low</option>
          <option>Newest first</option>
        </select>
      </div>
    </div>
  )
}
