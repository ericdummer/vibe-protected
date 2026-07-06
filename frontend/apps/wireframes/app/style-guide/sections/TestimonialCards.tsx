const testimonials = [
  {
    quote: "Best Renter made my apartment search so easy. I found my perfect place in Back Bay within a week and the whole application process was online.",
    name: "Priya Sharma",
    role: "Tenant since 2023",
    initials: "PS",
    color: "bg-purple-600",
    rating: 5,
  },
  {
    quote: "As a property manager, I've cut my admin time in half. The automated rent collection alone is worth it. My tenants love the maintenance request portal.",
    name: "David Chen",
    role: "Property Manager, 32 units",
    initials: "DC",
    color: "bg-teal-600",
    rating: 5,
  },
  {
    quote: "I was skeptical at first, but the virtual tours saved me so much time. I signed my lease without ever visiting in person and had zero surprises on move-in day.",
    name: "Morgan Taylor",
    role: "Tenant since 2024",
    initials: "MT",
    color: "bg-blue-600",
    rating: 4,
  },
]

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg className={`h-4 w-4 ${filled ? "text-amber-400 fill-current" : "text-slate-200 fill-current"}`} viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  )
}

export default function TestimonialCards() {
  return (
    <section className="p-8 space-y-6 bg-slate-50 -mx-0">
      <h2 className="text-2xl font-bold text-slate-900">Testimonials</h2>

      <div className="grid grid-cols-3 gap-6">
        {testimonials.map((t) => (
          <div key={t.name} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 flex flex-col">
            <div className="flex gap-0.5">
              {[...Array(5)].map((_, i) => (
                <StarIcon key={i} filled={i < t.rating} />
              ))}
            </div>
            <p className="text-slate-600 text-sm leading-relaxed flex-1">&ldquo;{t.quote}&rdquo;</p>
            <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
              <div className={`${t.color} h-9 w-9 rounded-full flex items-center justify-center text-white text-sm font-semibold shrink-0`}>
                {t.initials}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                <p className="text-xs text-slate-500">{t.role}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
