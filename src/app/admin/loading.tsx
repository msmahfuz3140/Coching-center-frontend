import DashboardLayout from '@/components/layout/DashboardLayout'
import { Skeleton, SkeletonPage } from '@/components/ui/Skeleton'

export default function AdminLoading() {
  return (
    <DashboardLayout>
      <SkeletonPage stats={4} cards={6} />
    </DashboardLayout>
  )
}
