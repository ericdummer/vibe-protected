function Shimmer({ className }: { className: string }) {
  return <div className={`bg-slate-200 animate-pulse rounded ${className}`} />
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <Shimmer className="h-48 w-full rounded-none" />
      <div className="p-4 space-y-3">
        <div className="flex justify-between">
          <Shimmer className="h-6 w-24" />
          <Shimmer className="h-6 w-16" />
        </div>
        <Shimmer className="h-4 w-3/4" />
        <Shimmer className="h-4 w-1/2" />
        <div className="flex gap-2">
          <Shimmer className="h-5 w-16 rounded-full" />
          <Shimmer className="h-5 w-14 rounded-full" />
          <Shimmer className="h-5 w-18 rounded-full" />
        </div>
        <Shimmer className="h-9 w-full" />
      </div>
    </div>
  )
}

function SkeletonListCard() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex">
      <Shimmer className="w-56 h-40 rounded-none shrink-0" />
      <div className="flex-1 p-5 space-y-3">
        <div className="flex justify-between">
          <Shimmer className="h-7 w-28" />
          <Shimmer className="h-7 w-20" />
        </div>
        <Shimmer className="h-4 w-3/4" />
        <Shimmer className="h-4 w-1/2" />
        <div className="flex gap-2">
          <Shimmer className="h-5 w-20 rounded-full" />
          <Shimmer className="h-5 w-16 rounded-full" />
          <Shimmer className="h-5 w-24 rounded-full" />
        </div>
        <div className="flex gap-3 pt-1">
          <Shimmer className="h-9 w-28" />
          <Shimmer className="h-9 w-32" />
        </div>
      </div>
    </div>
  )
}

function SkeletonStat() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
      <Shimmer className="h-4 w-24" />
      <Shimmer className="h-9 w-20" />
      <Shimmer className="h-4 w-32" />
    </div>
  )
}

export default function SkeletonLoading() {
  return (
    <section className="p-8 space-y-8">
      <h2 className="text-2xl font-bold text-slate-900">Skeleton / Loading States</h2>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Gallery Card Skeletons</h3>
        <div className="grid grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">List Card Skeletons</h3>
        <div className="space-y-4">
          <SkeletonListCard />
          <SkeletonListCard />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Stat Card Skeletons</h3>
        <div className="grid grid-cols-4 gap-4">
          <SkeletonStat />
          <SkeletonStat />
          <SkeletonStat />
          <SkeletonStat />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Text Content Skeleton</h3>
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <Shimmer className="h-7 w-1/3" />
          <Shimmer className="h-4 w-full" />
          <Shimmer className="h-4 w-5/6" />
          <Shimmer className="h-4 w-4/5" />
          <Shimmer className="h-4 w-3/4" />
          <div className="pt-2 flex gap-3">
            <Shimmer className="h-9 w-28" />
            <Shimmer className="h-9 w-32" />
          </div>
        </div>
      </div>
    </section>
  )
}
