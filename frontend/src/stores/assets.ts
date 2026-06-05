import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { AssetDto, CreateAssetRequest } from '@/api/types'

const MOCK_ASSETS: AssetDto[] = [
  { id: '1', snapshotDate: '2025-05-01', totalAsset: '3280000', totalLiability: '450000', netWorth: '2830000', note: null, createdAt: '2025-05-01T08:00:00Z' },
  { id: '2', snapshotDate: '2025-04-01', totalAsset: '3150000', totalLiability: '460000', netWorth: '2690000', note: null, createdAt: '2025-04-01T08:00:00Z' },
  { id: '3', snapshotDate: '2025-03-01', totalAsset: '3050000', totalLiability: '470000', netWorth: '2580000', note: null, createdAt: '2025-03-01T08:00:00Z' },
  { id: '4', snapshotDate: '2025-02-01', totalAsset: '2920000', totalLiability: '475000', netWorth: '2445000', note: null, createdAt: '2025-02-01T08:00:00Z' },
  { id: '5', snapshotDate: '2025-01-01', totalAsset: '2800000', totalLiability: '480000', netWorth: '2320000', note: '年初快照', createdAt: '2025-01-01T08:00:00Z' },
]

export const useAssetsStore = defineStore('assets', () => {
  const assets = ref<AssetDto[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const latestNetWorth = computed(() =>
    assets.value.length > 0 ? parseFloat(assets.value[0].netWorth) : 0
  )

  const netWorthTrend = computed(() =>
    assets.value.map(a => ({
      date: a.snapshotDate,
      value: parseFloat(a.netWorth),
    })).reverse()
  )

  async function fetchAssets() {
    loading.value = true
    error.value = null
    try {
      // TODO: replace with API call
      assets.value = MOCK_ASSETS
    } finally {
      loading.value = false
    }
  }

  async function createAsset(_req: CreateAssetRequest) {
    // TODO: POST /api/v1/assets
    console.log('createAsset — API not connected yet')
  }

  return { assets, loading, error, latestNetWorth, netWorthTrend, fetchAssets, createAsset }
})
