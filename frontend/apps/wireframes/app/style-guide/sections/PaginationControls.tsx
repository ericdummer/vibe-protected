"use client"

import { useState } from "react"

function ChevronLeft() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  )
}

function ChevronRight() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  )
}

const TOTAL_PAGES = 10

export default function PaginationControls() {
  const [page, setPage] = useState(3)

  function getPages(): (number | "...")[] {
    if (TOTAL_PAGES <= 7) return Array.from({ length: TOTAL_PAGES }, (_, i) => i + 1)
    if (page <= 4) return [1, 2, 3, 4, 5, "...", TOTAL_PAGES]
    if (page >= TOTAL_PAGES - 3) return [1, "...", TOTAL_PAGES - 4, TOTAL_PAGES - 3, TOTAL_PAGES - 2, TOTAL_PAGES - 1, TOTAL_PAGES]
    return [1, "...", page - 1, page, page + 1, "...", TOTAL_PAGES]
  }

  return (
    <section className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Pagination Controls</h2>

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          Page <span className="font-medium text-slate-800">{page}</span> of{" "}
          <span className="font-medium text-slate-800">{TOTAL_PAGES}</span> · 142 results
        </p>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft /> Previous
          </button>

          <div className="flex items-center gap-1 mx-1">
            {getPages().map((p, i) =>
              p === "..." ? (
                <span key={`ellipsis-${i}`} className="px-2 py-2 text-sm text-slate-400">…</span>
              ) : (
                <button
                  key={p}
                  onClick={() => setPage(p as number)}
                  className={`h-9 w-9 rounded-lg text-sm font-medium transition-colors ${
                    page === p
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {p}
                </button>
              )
            )}
          </div>

          <button
            onClick={() => setPage((p) => Math.min(TOTAL_PAGES, p + 1))}
            disabled={page === TOTAL_PAGES}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Next <ChevronRight />
          </button>
        </div>
      </div>

      {/* Simple variant */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Simple Prev / Next</h3>
        <div className="flex items-center justify-between border border-slate-200 rounded-xl px-4 py-3 bg-white">
          <button className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors">
            <ChevronLeft /> Previous page
          </button>
          <p className="text-sm text-slate-500">Page 3 of 10</p>
          <button className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors">
            Next page <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  )
}
