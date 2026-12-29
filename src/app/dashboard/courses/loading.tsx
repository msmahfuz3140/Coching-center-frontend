import DashboardLayout from '@/components/layout/DashboardLayout'
import { Skeleton, SkeletonStats } from '@/components/ui/Skeleton'

export default function DashboardCoursesLoading() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <Skeleton className="h-40 rounded-3xl" />
        <SkeletonStats count={4} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card-surface space-y-3 p-5">
              <Skeleton className="h-36 rounded-2xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-9 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
