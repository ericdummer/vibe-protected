const initials = [
  { letters: "JD", color: "bg-blue-600" },
  { letters: "SR", color: "bg-teal-600" },
  { letters: "MK", color: "bg-purple-600" },
  { letters: "AL", color: "bg-amber-500" },
]

export default function AvatarVariants() {
  return (
    <section className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Avatar Variants</h2>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Initials Avatars</h3>
        <div className="flex flex-wrap items-center gap-4">
          {initials.map((a) => (
            <div key={a.letters} className={`${a.color} h-10 w-10 rounded-full flex items-center justify-center text-white text-sm font-semibold`}>
              {a.letters}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Sizes</h3>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col items-center gap-2">
            <div className="bg-blue-600 h-6 w-6 rounded-full flex items-center justify-center text-white text-xs font-semibold">JD</div>
            <span className="text-xs text-slate-500">XS</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="bg-blue-600 h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-semibold">JD</div>
            <span className="text-xs text-slate-500">SM</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="bg-blue-600 h-10 w-10 rounded-full flex items-center justify-center text-white text-sm font-semibold">JD</div>
            <span className="text-xs text-slate-500">MD</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="bg-blue-600 h-14 w-14 rounded-full flex items-center justify-center text-white text-lg font-semibold">JD</div>
            <span className="text-xs text-slate-500">LG</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="bg-blue-600 h-20 w-20 rounded-full flex items-center justify-center text-white text-2xl font-bold">JD</div>
            <span className="text-xs text-slate-500">XL</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">With Status Indicator</h3>
        <div className="flex flex-wrap items-center gap-6">
          <div className="relative">
            <div className="bg-blue-600 h-10 w-10 rounded-full flex items-center justify-center text-white text-sm font-semibold">JD</div>
            <span className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-white" />
          </div>
          <div className="relative">
            <div className="bg-teal-600 h-10 w-10 rounded-full flex items-center justify-center text-white text-sm font-semibold">SR</div>
            <span className="absolute bottom-0 right-0 h-3 w-3 bg-amber-500 rounded-full border-2 border-white" />
          </div>
          <div className="relative">
            <div className="bg-purple-600 h-10 w-10 rounded-full flex items-center justify-center text-white text-sm font-semibold">MK</div>
            <span className="absolute bottom-0 right-0 h-3 w-3 bg-red-500 rounded-full border-2 border-white" />
          </div>
          <div className="relative">
            <div className="bg-slate-400 h-10 w-10 rounded-full flex items-center justify-center text-white text-sm font-semibold">AL</div>
            <span className="absolute bottom-0 right-0 h-3 w-3 bg-slate-300 rounded-full border-2 border-white" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Avatar Group</h3>
        <div className="flex -space-x-2">
          {[
            { letters: "JD", color: "bg-blue-600" },
            { letters: "SR", color: "bg-teal-600" },
            { letters: "MK", color: "bg-purple-600" },
            { letters: "AL", color: "bg-amber-500" },
          ].map((a, i) => (
            <div key={i} className={`${a.color} h-9 w-9 rounded-full flex items-center justify-center text-white text-xs font-semibold border-2 border-white`}>
              {a.letters}
            </div>
          ))}
          <div className="bg-slate-200 h-9 w-9 rounded-full flex items-center justify-center text-slate-600 text-xs font-semibold border-2 border-white">
            +5
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Shapes</h3>
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 h-10 w-10 rounded-full flex items-center justify-center text-white text-sm font-semibold">JD</div>
          <div className="bg-blue-600 h-10 w-10 rounded-lg flex items-center justify-center text-white text-sm font-semibold">JD</div>
          <div className="bg-blue-600 h-10 w-10 rounded flex items-center justify-center text-white text-sm font-semibold">JD</div>
        </div>
      </div>
    </section>
  )
}
