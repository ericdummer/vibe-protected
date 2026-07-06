"use client"

import { useState } from "react"
import { properties } from "../mock-data"

function ChevronLeft() {
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  )
}

function ChevronRight() {
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  )
}

function PhoneIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
    </svg>
  )
}

const property = properties[0]

const amenities = [
  "Swimming Pool", "Fitness Center", "Parking", "Pet-Friendly",
  "In-Unit Laundry", "Rooftop Deck", "Balcony", "Concierge",
]

export default function PropertyDetail() {
  const [imgIndex, setImgIndex] = useState(0)
  const images = property.images

  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Property Detail View</h2>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {/* Image carousel */}
        <div className="relative h-72 bg-slate-100 group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[imgIndex]} alt={property.unit} className="h-full w-full object-cover" />
          <button
            onClick={() => setImgIndex((i) => (i - 1 + images.length) % images.length)}
            className="absolute left-4 top-1/2 -translate-y-1/2 h-10 w-10 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronLeft />
          </button>
          <button
            onClick={() => setImgIndex((i) => (i + 1) % images.length)}
            className="absolute right-4 top-1/2 -translate-y-1/2 h-10 w-10 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronRight />
          </button>
          <div className="absolute bottom-4 right-4 bg-black/50 text-white text-xs px-3 py-1 rounded-full">
            {imgIndex + 1} / {images.length}
          </div>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => setImgIndex(i)}
                className={`h-2 w-2 rounded-full transition-colors ${i === imgIndex ? "bg-white" : "bg-white/50"}`}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 p-6">
          <div className="col-span-2 space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-3xl font-bold text-slate-900">${property.price.toLocaleString()}<span className="text-lg font-normal text-slate-500">/month</span></h3>
                <p className="text-xl font-semibold text-slate-800 mt-1">{property.unit}</p>
                <p className="text-slate-500">{property.address}</p>
              </div>
              <span className="px-3 py-1.5 rounded-full text-sm font-semibold bg-green-500 text-white">
                {property.availability}
              </span>
            </div>

            <div className="flex gap-6 py-4 border-y border-slate-100">
              {[
                { label: "Bedrooms", value: property.beds },
                { label: "Bathrooms", value: property.baths },
                { label: "Square Feet", value: `${property.sqft.toLocaleString()} sqft` },
                { label: "Available", value: "Aug 1, 2025" },
              ].map((item) => (
                <div key={item.label}>
                  <p className="text-2xl font-bold text-slate-900">{item.value}</p>
                  <p className="text-sm text-slate-500">{item.label}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold text-slate-900">Description</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                This beautiful {property.beds}-bedroom unit in Back Bay features modern finishes throughout, including stainless steel appliances, hardwood floors, and large windows with city views. The open floor plan is perfect for entertaining. Building amenities include a rooftop deck, fitness center, and 24-hour concierge.
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-slate-900">Amenities</h4>
              <div className="flex flex-wrap gap-2">
                {amenities.map((a) => (
                  <span key={a} className="px-3 py-1 rounded-full text-sm bg-slate-100 text-slate-700">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-xl p-4 space-y-3 border border-slate-200">
              <div className="flex items-center gap-3">
                <div className="bg-teal-600 h-12 w-12 rounded-full flex items-center justify-center text-white font-bold">SR</div>
                <div>
                  <p className="font-semibold text-slate-900">Sarah Reynolds</p>
                  <p className="text-sm text-slate-500">Senior Leasing Agent</p>
                </div>
              </div>
              <div className="space-y-2">
                <a href="#" className="flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 transition-colors">
                  <PhoneIcon /> (617) 555-0142
                </a>
              </div>
              <button className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
                Schedule Tour
              </button>
              <button className="w-full py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-white transition-colors">
                Send Message
              </button>
            </div>

            <button className="w-full py-3 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-colors">
              Apply Now — $50 fee
            </button>

            <p className="text-xs text-slate-400 text-center">Applications are reviewed within 24 hours</p>
          </div>
        </div>
      </div>
    </section>
  )
}
