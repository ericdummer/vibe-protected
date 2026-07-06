"use client"

import { useState } from "react"

function ImageFallback() {
  return (
    <div className="h-full w-full bg-slate-100 flex flex-col items-center justify-center gap-2 text-slate-400">
      <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
      </svg>
      <span className="text-xs font-medium">Image unavailable</span>
    </div>
  )
}

function PropertyCardWithBrokenImage() {
  const [error, setError] = useState(true)

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden w-64">
      <div className="relative h-40">
        {error ? (
          <ImageFallback />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="https://example.invalid/broken.jpg"
            alt="Unit 3F"
            className="h-full w-full object-cover"
            onError={() => setError(true)}
          />
        )}
        <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-xs font-semibold text-white bg-red-500">
          Unavailable
        </span>
      </div>
      <div className="p-3 space-y-1">
        <p className="font-bold text-slate-900">$2,200<span className="text-sm font-normal text-slate-500">/mo</span></p>
        <p className="text-sm text-slate-700">Unit 3F</p>
        <p className="text-xs text-slate-400">77 Summer St, Boston</p>
        <p className="text-xs text-slate-500">2 bd · 1 ba · 890 sqft</p>
      </div>
    </div>
  )
}

export default function ImageNotFound() {
  return (
    <section className="p-8 space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Image Not Found / Error State</h2>
      <p className="text-sm text-slate-500">When a property image fails to load, a fallback placeholder is shown.</p>

      <div className="flex flex-wrap gap-6 items-start">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Card with broken image</p>
          <PropertyCardWithBrokenImage />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Fallback placeholder (direct)</p>
          <div className="w-64 h-40 rounded-xl border border-slate-200 overflow-hidden">
            <ImageFallback />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Inline / thumbnail</p>
          <div className="flex gap-3 items-center bg-white border border-slate-200 rounded-xl p-3">
            <div className="w-16 h-12 rounded-lg overflow-hidden border border-slate-200 shrink-0">
              <ImageFallback />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800">Unit 3F</p>
              <p className="text-xs text-slate-500">Photo not available</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
