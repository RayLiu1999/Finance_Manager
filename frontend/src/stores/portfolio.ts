import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  PortfolioSummaryDto,
  PortfolioHoldingDto,
  PnlReportDto,
} from '@/api/types'

// ── Mock data (no API yet) ───────────────────────────────────

const MOCK_HOLDINGS: PortfolioHoldingDto[] = [
  {
    symbol: '2330', market: 'TW', quantity: '500',
    avgCost: '685.00', currentPrice: '723.00',
    marketValue: '361500', unrealizedPnl: '19000', unrealizedPnlPct: '5.55',
    realizedPnl: '0',
  },
  {
    symbol: '0050', market: 'ETF', quantity: '1000',
    avgCost: '155.30', currentPrice: '168.62',
    marketValue: '168620', unrealizedPnl: '13320', unrealizedPnlPct: '8.58',
    realizedPnl: '12400',
  },
  {
    symbol: 'AAPL', market: 'US', quantity: '20',
    avgCost: '175.00', currentPrice: '199.80',
    marketValue: '3996', unrealizedPnl: '496', unrealizedPnlPct: '14.17',
    realizedPnl: '0',
  },
  {
    symbol: '2454', market: 'TW', quantity: '200',
    avgCost: '820.00', currentPrice: '798.00',
    marketValue: '159600', unrealizedPnl: '-4400', unrealizedPnlPct: '-2.68',
    realizedPnl: '8200',
  },
]

const MOCK_PNL: PnlReportDto[] = [
  { symbol: '0050', market: 'ETF', realizedPnl: '12400', totalFee: '441', totalTax: '294' },
  { symbol: '2454', market: 'TW',  realizedPnl: '8200',  totalFee: '350', totalTax: '462' },
  { symbol: '2330', market: 'TW',  realizedPnl: '0',     totalFee: '488', totalTax: '0' },
]

export const usePortfolioStore = defineStore('portfolio', () => {
  const summary = ref<PortfolioSummaryDto | null>(null)
  const pnlReport = ref<PnlReportDto[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const totalMarketValue = computed(() =>
    summary.value ? parseFloat(summary.value.totalMarketValue) : 0
  )
  const totalUnrealizedPnl = computed(() =>
    summary.value ? parseFloat(summary.value.totalUnrealizedPnl) : 0
  )
  const totalRealizedPnl = computed(() =>
    summary.value ? parseFloat(summary.value.totalRealizedPnl) : 0
  )

  function loadMockData() {
    const totalMarketVal = MOCK_HOLDINGS.reduce(
      (sum, h) => sum + parseFloat(h.marketValue ?? '0'), 0
    )
    const totalCost = MOCK_HOLDINGS.reduce(
      (sum, h) => sum + parseFloat(h.avgCost) * parseFloat(h.quantity), 0
    )
    const totalUnrealized = MOCK_HOLDINGS.reduce(
      (sum, h) => sum + parseFloat(h.unrealizedPnl ?? '0'), 0
    )
    const totalRealized = MOCK_HOLDINGS.reduce(
      (sum, h) => sum + parseFloat(h.realizedPnl), 0
    )
    summary.value = {
      totalMarketValue: totalMarketVal.toFixed(2),
      totalCost: totalCost.toFixed(2),
      totalUnrealizedPnl: totalUnrealized.toFixed(2),
      totalRealizedPnl: totalRealized.toFixed(2),
      holdings: MOCK_HOLDINGS,
    }
    pnlReport.value = MOCK_PNL
  }

  async function fetchSummary() {
    loading.value = true
    error.value = null
    try {
      // TODO: replace with API call
      loadMockData()
    } finally {
      loading.value = false
    }
  }

  async function fetchPnl() {
    loading.value = true
    error.value = null
    try {
      // TODO: replace with API call
      pnlReport.value = MOCK_PNL
    } finally {
      loading.value = false
    }
  }

  return {
    summary, pnlReport, loading, error,
    totalMarketValue, totalUnrealizedPnl, totalRealizedPnl,
    fetchSummary, fetchPnl,
  }
})
