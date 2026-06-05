import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { TradeDto, PlaceTradeRequest, GetTradesQuery, Market, TradeType } from '@/api/types'

const MOCK_TRADES: TradeDto[] = [
  {
    id: '1', symbol: '2330', market: 'TW', tradeDate: '2025-03-15',
    tradeType: 'BUY', quantity: '500', price: '685.00',
    fee: '487', tax: '0', totalAmount: '343487', note: null, createdAt: '2025-03-15T09:30:00Z',
  },
  {
    id: '2', symbol: '0050', market: 'ETF', tradeDate: '2025-02-20',
    tradeType: 'BUY', quantity: '1000', price: '155.30',
    fee: '441', tax: '0', totalAmount: '155741', note: null, createdAt: '2025-02-20T10:00:00Z',
  },
  {
    id: '3', symbol: '2454', market: 'TW', tradeDate: '2025-01-10',
    tradeType: 'BUY', quantity: '200', price: '820.00',
    fee: '350', tax: '0', totalAmount: '164350', note: '聯發科低接', createdAt: '2025-01-10T09:15:00Z',
  },
  {
    id: '4', symbol: '0050', market: 'ETF', tradeDate: '2024-12-05',
    tradeType: 'SELL', quantity: '500', price: '162.00',
    fee: '231', tax: '81', totalAmount: '80688', note: null, createdAt: '2024-12-05T10:30:00Z',
  },
  {
    id: '5', symbol: 'AAPL', market: 'US', tradeDate: '2024-11-20',
    tradeType: 'BUY', quantity: '20', price: '175.00',
    fee: '0', tax: '0', totalAmount: '3500', note: null, createdAt: '2024-11-20T15:00:00Z',
  },
]

export const useTradesStore = defineStore('trades', () => {
  const trades = ref<TradeDto[]>([])
  const total = ref(0)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Filter state
  const filterSymbol = ref('')
  const filterMarket = ref<Market | ''>('')
  const filterType = ref<TradeType | ''>('')
  const page = ref(1)
  const limit = ref(20)

  const filteredTrades = computed(() => {
    return trades.value.filter(t => {
      if (filterSymbol.value && !t.symbol.includes(filterSymbol.value.toUpperCase())) return false
      if (filterMarket.value && t.market !== filterMarket.value) return false
      if (filterType.value && t.tradeType !== filterType.value) return false
      return true
    })
  })

  const totalBuyAmount = computed(() =>
    trades.value.filter(t => t.tradeType === 'BUY')
      .reduce((sum, t) => sum + parseFloat(t.totalAmount), 0)
  )
  const totalSellAmount = computed(() =>
    trades.value.filter(t => t.tradeType === 'SELL')
      .reduce((sum, t) => sum + parseFloat(t.totalAmount), 0)
  )
  const totalFee = computed(() =>
    trades.value.reduce((sum, t) => sum + parseFloat(t.fee), 0)
  )

  async function fetchTrades(_query?: GetTradesQuery) {
    loading.value = true
    error.value = null
    try {
      // TODO: replace with API call
      trades.value = MOCK_TRADES
      total.value = MOCK_TRADES.length
    } finally {
      loading.value = false
    }
  }

  async function placeTrade(_req: PlaceTradeRequest) {
    // TODO: POST /api/v1/trades
    console.log('placeTrade — API not connected yet')
  }

  async function deleteTrade(_id: string) {
    // TODO: DELETE /api/v1/trades/:id
    console.log('deleteTrade — API not connected yet')
  }

  return {
    trades, total, loading, error,
    filterSymbol, filterMarket, filterType, page, limit,
    filteredTrades, totalBuyAmount, totalSellAmount, totalFee,
    fetchTrades, placeTrade, deleteTrade,
  }
})
