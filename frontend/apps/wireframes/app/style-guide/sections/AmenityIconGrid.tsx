const amenities = [
  { label: "Swimming Pool", icon: "🏊" },
  { label: "Fitness Center", icon: "🏋️" },
  { label: "Parking", icon: "🚗" },
  { label: "Pet-Friendly", icon: "🐾" },
  { label: "In-Unit Laundry", icon: "🧺" },
  { label: "Rooftop Deck", icon: "🌇" },
  { label: "Balcony / Patio", icon: "🌿" },
  { label: "Concierge", icon: "🔑" },
  { label: "Bike Storage", icon: "🚲" },
  { label: "EV Charging", icon: "⚡" },
  { label: "Storage Unit", icon: "📦" },
  { label: "Air Conditioning", icon: "❄️" },
  { label: "Dishwasher", icon: "🍽️" },
  { label: "Hardwood Floors", icon: "🪵" },
  { label: "High-Speed Internet", icon: "📶" },
  { label: "24h Security", icon: "🛡️" },
]

export default function AmenityIconGrid() {
  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Amenity Icon Grid</h2>
      <div className="grid grid-cols-4 gap-4">
        {amenities.map((amenity) => (
          <div
            key={amenity.label}
            className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-colors cursor-default"
          >
            <span className="text-2xl" role="img" aria-label={amenity.label}>{amenity.icon}</span>
            <span className="text-sm font-medium text-slate-700">{amenity.label}</span>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Compact Chip Style</h3>
        <div className="flex flex-wrap gap-2">
          {amenities.slice(0, 8).map((amenity) => (
            <span key={amenity.label} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 rounded-full text-sm hover:bg-slate-200 transition-colors">
              <span>{amenity.icon}</span>
              {amenity.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
