import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton'

export default function CoursesLoading() {
  return (
    <div className="min-h-screen bg-[var(--background)] pb-16">
      <section className="relative overflow-hidden bg-[#0b1220] pt-16 pb-28 text-white">
        <div className="relative mx-auto max-w-7xl px-5">
          <Skeleton className="mx-auto h-7 w-28 rounded-full bg-white/10" />
          <Skeleton className="mx-auto mt-7 h-12 w-3/4 max-w-2xl bg-white/10" />
          <Skeleton className="mx-auto mt-3 h-12 w-1/2 max-w-lg bg-white/10" />
          <Skeleton className="mx-auto mt-6 h-4 w-2/3 max-w-md bg-white/10" />
          <div className="mx-auto mt-10 max-w-3xl">
            <Skeleton className="h-16 w-full rounded-2xl bg-white/10" />
          </div>
        </div>
      </section>
      <div className="container-page -mt-10">
        <div className="card-surface mb-8 p-6">
          <Skeleton className="h-3 w-28" />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    </div>
  )
}
