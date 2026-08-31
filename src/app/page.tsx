'use client'

import dynamic from 'next/dynamic'
import { useDashboardStore } from '@/lib/store'
import { DashboardLayout } from '@/components/dashboard/dashboard-layout'
import { Skeleton } from '@/components/ui/skeleton'

const OverviewView = dynamic(
  () => import('@/components/dashboard/overview-view').then((m) => m.OverviewView),
  { loading: () => <PageSkeleton />, ssr: false }
)
const BrandDashboard = dynamic(
  () => import('@/components/dashboard/brand-dashboard').then((m) => m.BrandDashboard),
  { loading: () => <PageSkeleton />, ssr: false }
)
const RegulatorDashboard = dynamic(
  () => import('@/components/dashboard/regulator-dashboard').then((m) => m.RegulatorDashboard),
  { loading: () => <PageSkeleton />, ssr: false }
)
const DealerView = dynamic(
  () => import('@/components/dashboard/dealer-view').then((m) => m.DealerView),
  { loading: () => <PageSkeleton />, ssr: false }
)
const ReportsView = dynamic(
  () => import('@/components/dashboard/reports-view').then((m) => m.ReportsView),
  { loading: () => <PageSkeleton />, ssr: false }
)
const ProductCatalog = dynamic(
  () => import('@/components/dashboard/product-catalog').then((m) => m.ProductCatalog),
  { loading: () => <PageSkeleton />, ssr: false }
)
const VerificationSimulator = dynamic(
  () => import('@/components/dashboard/verification-sim').then((m) => m.VerificationSimulator),
  { loading: () => <PageSkeleton />, ssr: false }
)
const BatchLookup = dynamic(
  () => import('@/components/dashboard/batch-lookup').then((m) => m.BatchLookup),
  { loading: () => <PageSkeleton />, ssr: false }
)
const ModelVersionMgmt = dynamic(
  () => import('@/components/dashboard/model-version-mgmt').then((m) => m.ModelVersionMgmt),
  { loading: () => <PageSkeleton />, ssr: false }
)

function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  )
}

export default function Home() {
  const activeView = useDashboardStore((s) => s.activeView)

  return (
    <DashboardLayout>
      {activeView === 'overview' && <OverviewView />}
      {activeView === 'brand' && <BrandDashboard />}
      {activeView === 'regulator' && <RegulatorDashboard />}
      {activeView === 'dealer' && <DealerView />}
      {activeView === 'products' && <ProductCatalog />}
      {activeView === 'reports' && <ReportsView />}
      {activeView === 'batch' && <BatchLookup />}
      {activeView === 'verify' && <VerificationSimulator />}
      {activeView === 'models' && <ModelVersionMgmt />}
    </DashboardLayout>
  )
}
