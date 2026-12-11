import DashboardLayout from '@/components/layout/DashboardLayout'
import { Skeleton, SkeletonPage } from '@/components/ui/Skeleton'

export default function DashboardLoading() {
  return (
    <DashboardLayout>
      <SkeletonPage stats={4} cards={4} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="card-surface p-6">
          <Skeleton className="h-5 w-40" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        </div>
        <div className="card-surface p-6">
          <Skeleton className="h-5 w-32" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
