"use client"

import { useState } from "react"

function UploadIcon() {
  return (
    <svg className="h-8 w-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  )
}

export default function FormElements() {
  const [toggle, setToggle] = useState(false)
  const [range, setRange] = useState(2500)

  return (
    <section className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Form Elements</h2>

      <div className="grid grid-cols-2 gap-8">
        <div className="space-y-5">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              defaultValue="Jane Doe"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Email Address</label>
            <input
              type="email"
              placeholder="jane@example.com"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Password</label>
            <input
              type="password"
              defaultValue="supersecret"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Move-in Date</label>
            <input
              type="date"
              defaultValue="2025-08-01"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Unit Type</label>
            <select defaultValue="2br" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow bg-white">
              <option value="">Select unit type...</option>
              <option value="studio">Studio</option>
              <option value="1br">1 Bedroom</option>
              <option value="2br">2 Bedrooms</option>
              <option value="3br">3 Bedrooms</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Notes</label>
            <textarea
              rows={3}
              defaultValue="Looking for a pet-friendly unit on an upper floor with natural light."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow resize-none"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">Amenities Required</label>
            {["Pet-friendly", "Parking included", "In-unit laundry", "Gym access"].map((item, i) => (
              <label key={item} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  defaultChecked={i < 2}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-slate-700">{item}</span>
              </label>
            ))}
            <label className="flex items-center gap-3 cursor-pointer opacity-50">
              <input type="checkbox" disabled className="h-4 w-4 rounded border-slate-300 text-blue-600" />
              <span className="text-sm text-slate-700">Rooftop access (unavailable in your area)</span>
            </label>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-slate-700">Lease Term</label>
            {["Month-to-month", "6 months", "12 months", "24 months"].map((item, i) => (
              <label key={item} className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="lease"
                  defaultChecked={i === 2}
                  className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-slate-700">{item}</span>
              </label>
            ))}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-700">Email Notifications</label>
              <button
                type="button"
                onClick={() => setToggle(!toggle)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${toggle ? "bg-blue-600" : "bg-slate-200"}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${toggle ? "translate-x-6" : "translate-x-1"}`} />
              </button>
            </div>
            <p className="text-xs text-slate-400">Receive email alerts for new listings and lease updates.</p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-700">Max Monthly Budget</label>
              <span className="text-sm font-semibold text-blue-600">${range.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={500}
              max={10000}
              step={50}
              value={range}
              onChange={(e) => setRange(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-600"
            />
            <div className="flex justify-between text-xs text-slate-400">
              <span>$500</span>
              <span>$10,000</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Upload Documents</label>
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center gap-2 text-center hover:border-blue-400 hover:bg-blue-50 transition-colors cursor-pointer">
              <UploadIcon />
              <p className="text-sm font-medium text-slate-700">Click to upload or drag and drop</p>
              <p className="text-xs text-slate-400">PDF, PNG, JPG up to 10MB</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
