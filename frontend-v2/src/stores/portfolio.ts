/**
 * portfolio store — 持股與財務資料的中央狀態
 * 目前使用 Mock 資料，待後端 API 完成後替換為 axios 呼叫
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { mockData } from '@/data/mock'
import type { Holding, PortfolioData } from '@/types'

export const usePortfolioStore = defineStore('portfolio', () => {
  // ── State ──────────────────────────────────────────────────
  const data = ref<PortfolioData>(mockData)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ── Getters ────────────────────────────────────────────────
  const holdings = computed<Holding[]>(() => data.value.holdings)
  const totalValue = computed(() => data.value.totalValue)
  const totalCost = computed(() => data.value.totalCost)
  const unrealized = computed(() => data.value.unrealized)
  const dayPnl = computed(() => data.value.dayPnl)
  const cash = computed(() => data.value.cash)
  const netWorth = computed(() => data.value.netWorth)
  const trend = computed(() => data.value.trend)
  const realized = computed(() => data.value.realized)
  const realizedTotal = computed(() => data.value.realizedTotal)
  const sectors = computed(() => data.value.sectors)
  const cashflow = computed(() => data.value.cashflow)
  const goals = computed(() => data.value.goals)
  const txns = computed(() => data.value.txns)
  const backtest = computed(() => data.value.backtest)

  // ROI 報酬率
  const roi = computed(() =>
    totalCost.value > 0 ? (unrealized.value / totalCost.value) * 100 : 0
  )

  // ── Actions ────────────────────────────────────────────────
  /**
   * 取得最新持股資料（目前直接回傳 mock，未來替換為 API）
   */
  async function fetchPortfolio(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      // TODO: 替換為 API 呼叫
      // const response = await axios.get('/api/v1/portfolio/summary')
      // data.value = response.data.data
      await new Promise((resolve) => setTimeout(resolve, 0)) // 模擬非同步
      data.value = mockData
    } catch (err) {
      error.value = err instanceof Error ? err.message : '資料載入失敗'
    } finally {
      loading.value = false
    }
  }

  return {
    // State
    data,
    loading,
    error,
    // Getters
    holdings,
    totalValue,
    totalCost,
    unrealized,
    dayPnl,
    cash,
    netWorth,
    trend,
    realized,
    realizedTotal,
    sectors,
    cashflow,
    goals,
    txns,
    backtest,
    roi,
    // Actions
    fetchPortfolio,
  }
})
