import { Skeleton } from '@/components/ui/Skeleton'

export default function CourseDetailsLoading() {
  return (
    <div className="container-page py-6 sm:py-10">
      <div className="space-y-6">
        <Skeleton className="h-56 rounded-3xl sm:h-64" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="card-surface p-6">
              <Skeleton className="h-5 w-40" />
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-xl" />
                ))}
              </div>
            </div>
          </div>
          <div className="card-surface space-y-3 p-6">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </div>
    </div>
  )
}
