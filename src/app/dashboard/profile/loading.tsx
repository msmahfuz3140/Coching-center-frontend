import DashboardLayout from '@/components/layout/DashboardLayout'
import { Skeleton, SkeletonStats } from '@/components/ui/Skeleton'

export default function ProfileLoading() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="card-surface flex items-center gap-5 p-6">
          <Skeleton className="h-24 w-24 shrink-0 rounded-full" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
        <SkeletonStats count={4} />
        <div className="card-surface space-y-3 p-6">
          <Skeleton className="h-5 w-40" />
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
