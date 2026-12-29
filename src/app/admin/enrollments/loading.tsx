import DashboardLayout from '@/components/layout/DashboardLayout'
import { Skeleton, SkeletonStats, SkeletonTable } from '@/components/ui/Skeleton'

export default function AdminEnrollmentsLoading() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <Skeleton className="h-40 rounded-3xl" />
        <SkeletonStats count={4} />
        <SkeletonTable rows={7} cols={5} />
      </div>
    </DashboardLayout>
  )
}
