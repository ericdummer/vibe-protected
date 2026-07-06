"use client"

import { useState } from "react"
import { properties, type Property } from "../mock-data"

type View = "list" | "gallery" | "map"

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg className={`h-5 w-5 transition-colors ${filled ? "text-red-500 fill-current" : "text-white"}`} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} fill={filled ? "currentColor" : "none"}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  )
}

function ChevronLeft() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  )
}

function ChevronRight() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  )
}

function BrokenImage() {
  return (
    <div className="h-full w-full bg-slate-100 flex flex-col items-center justify-center gap-2 text-slate-400">
      <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
      </svg>
      <span className="text-xs font-medium">Image unavailable</span>
    </div>
  )
}

function AvailabilityBadge({ status }: { status: Property["availability"] }) {
  const styles = {
    "Available Now": "bg-green-500",
    "Available Soon": "bg-amber-500",
    "Unavailable": "bg-red-500",
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold text-white ${styles[status]}`}>
      {status}
    </span>
  )
}

function ImageCarousel({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0)
  const [imgError, setImgError] = useState(false)

  function prev(e: React.MouseEvent) {
    e.preventDefault()
    setIndex((i) => (i - 1 + images.length) % images.length)
    setImgError(false)
  }

  function next(e: React.MouseEvent) {
    e.preventDefault()
    setIndex((i) => (i + 1) % images.length)
    setImgError(false)
  }

  return (
    <div className="relative h-full w-full group">
      {imgError ? (
        <BrokenImage />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={images[index]}
          alt={alt}
          className="h-full w-full object-cover"
          onError={() => setImgError(true)}
        />
      )}
      {images.length > 1 && !imgError && (
        <>
          <button
            onClick={prev}
            className="absolute left-2 top-1/2 -translate-y-1/2 h-7 w-7 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronLeft />
          </button>
          <button
            onClick={next}
            className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <ChevronRight />
          </button>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
            {images.map((_, i) => (
              <div key={i} className={`h-1.5 w-1.5 rounded-full transition-colors ${i === index ? "bg-white" : "bg-white/50"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function GalleryCard({ property }: { property: Property }) {
  const [saved, setSaved] = useState(property.saved)

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
      <div className="relative h-48">
        <ImageCarousel images={property.images} alt={property.unit} />
        <div className="absolute top-3 left-3">
          <AvailabilityBadge status={property.availability} />
        </div>
        <button
          onClick={() => setSaved(!saved)}
          className="absolute top-3 right-3 h-8 w-8 bg-black/30 hover:bg-black/50 rounded-full flex items-center justify-center transition-colors"
        >
          <HeartIcon filled={saved} />
        </button>
      </div>
      <div className="p-4 space-y-2">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-bold text-slate-900 text-lg">${property.price.toLocaleString()}<span className="text-sm font-normal text-slate-500">/mo</span></p>
            <p className="text-sm font-medium text-slate-800">{property.unit}</p>
          </div>
        </div>
        <p className="text-xs text-slate-500 truncate">{property.address}</p>
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span>{property.beds} bd</span>
          <span className="text-slate-300">·</span>
          <span>{property.baths} ba</span>
          <span className="text-slate-300">·</span>
          <span>{property.sqft.toLocaleString()} sqft</span>
        </div>
        <div className="flex flex-wrap gap-1 pt-1">
          {property.amenities.slice(0, 3).map((a) => (
            <span key={a} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600">{a}</span>
          ))}
          {property.amenities.length > 3 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600">+{property.amenities.length - 3}</span>
          )}
        </div>
        <button className="w-full mt-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
          View Details
        </button>
      </div>
    </div>
  )
}

function ListCard({ property }: { property: Property }) {
  const [saved, setSaved] = useState(property.saved)

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-md transition-shadow flex">
      <div className="relative w-56 shrink-0">
        <ImageCarousel images={property.images} alt={property.unit} />
        <div className="absolute top-3 left-3">
          <AvailabilityBadge status={property.availability} />
        </div>
      </div>
      <div className="flex-1 p-5 flex flex-col justify-between">
        <div className="space-y-2">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xl font-bold text-slate-900">${property.price.toLocaleString()}<span className="text-sm font-normal text-slate-500">/mo</span></p>
              <p className="font-medium text-slate-800">{property.unit} · {property.address}</p>
            </div>
            <button onClick={() => setSaved(!saved)} className="p-2 rounded-full hover:bg-slate-100 transition-colors">
              <HeartIcon filled={saved} />
            </button>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <span>{property.beds} bedrooms</span>
            <span className="text-slate-300">·</span>
            <span>{property.baths} bathrooms</span>
            <span className="text-slate-300">·</span>
            <span>{property.sqft.toLocaleString()} sqft</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {property.amenities.map((a) => (
              <span key={a} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600">{a}</span>
            ))}
          </div>
        </div>
        <div className="flex gap-3 pt-3">
          <button className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
            View Details
          </button>
          <button className="px-5 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
            Schedule Tour
          </button>
        </div>
      </div>
    </div>
  )
}

function MapView() {
  return (
    <div className="flex gap-4 h-96">
      <div className="flex-1 bg-slate-100 rounded-xl flex items-center justify-center relative overflow-hidden border border-slate-200">
        <div className="absolute inset-0 opacity-10">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="border-b border-slate-400" style={{ height: "12.5%" }} />
          ))}
          {[...Array(8)].map((_, i) => (
            <div key={i} className="absolute top-0 bottom-0 border-r border-slate-400" style={{ left: `${i * 12.5}%` }} />
          ))}
        </div>
        <div className="text-center space-y-2 relative">
          <svg className="h-12 w-12 text-slate-400 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
          <p className="text-slate-500 font-medium">Map view</p>
          <p className="text-slate-400 text-sm">6 properties in Boston</p>
          {[
            { top: "30%", left: "40%", price: "$2,850" },
            { top: "55%", left: "60%", price: "$3,400" },
            { top: "45%", left: "25%", price: "$1,950" },
          ].map((pin, i) => (
            <div key={i} className="absolute" style={{ top: pin.top, left: pin.left }}>
              <div className="bg-blue-600 text-white text-xs font-semibold px-2 py-1 rounded-full shadow-md whitespace-nowrap cursor-pointer hover:bg-blue-700 transition-colors">
                {pin.price}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="w-72 space-y-3 overflow-y-auto">
        {properties.slice(0, 3).map((p) => (
          <div key={p.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-blue-300 transition-colors cursor-pointer flex gap-3 p-3">
            <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0">
              <ImageCarousel images={p.images} alt={p.unit} />
            </div>
            <div>
              <p className="font-bold text-slate-900 text-sm">${p.price.toLocaleString()}/mo</p>
              <p className="text-xs text-slate-600">{p.unit}</p>
              <p className="text-xs text-slate-400 truncate">{p.address}</p>
              <p className="text-xs text-slate-500 mt-1">{p.beds}bd · {p.baths}ba · {p.sqft.toLocaleString()}sqft</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function PropertyListing({ view }: { view: View }) {
  return (
    <div className="p-6 space-y-4">
      {view === "gallery" && (
        <div className="grid grid-cols-3 gap-4">
          {properties.map((p) => <GalleryCard key={p.id} property={p} />)}
        </div>
      )}
      {view === "list" && (
        <div className="space-y-4">
          {properties.map((p) => <ListCard key={p.id} property={p} />)}
        </div>
      )}
      {view === "map" && <MapView />}
    </div>
  )
}
