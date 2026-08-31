import { create } from 'zustand'

interface DashboardStore {
  activeView: 'overview' | 'brand' | 'regulator' | 'dealer' | 'products' | 'reports' | 'batch' | 'verify' | 'models'
  setActiveView: (view: DashboardStore['activeView']) => void
  selectedDealerId: string | null
  setSelectedDealerId: (id: string | null) => void
  selectedDistrict: string | null
  setSelectedDistrict: (district: string | null) => void
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  activeView: 'overview',
  setActiveView: (view) => set({ activeView: view }),
  selectedDealerId: null,
  setSelectedDealerId: (id) => set({ selectedDealerId: id }),
  selectedDistrict: null,
  setSelectedDistrict: (district) => set({ selectedDistrict: district }),
}))
