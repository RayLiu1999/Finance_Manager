import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CashflowDto, CreateCashflowRequest } from '@/api/types'

const MOCK_CASHFLOWS: CashflowDto[] = [
  { id: '1',  transactionDate: '2025-05-25', type: 'INCOME',  category: '薪資',   amount: '65000',  description: '五月薪資',     createdAt: '2025-05-25T00:00:00Z' },
  { id: '2',  transactionDate: '2025-05-20', type: 'EXPENSE', category: '房租',   amount: '18000',  description: '五月房租',     createdAt: '2025-05-20T00:00:00Z' },
  { id: '3',  transactionDate: '2025-05-15', type: 'INVEST',  category: '股票',   amount: '50000',  description: '買入2330',     createdAt: '2025-05-15T00:00:00Z' },
  { id: '4',  transactionDate: '2025-05-10', type: 'EXPENSE', category: '餐飲',   amount: '4200',   description: null,           createdAt: '2025-05-10T00:00:00Z' },
  { id: '5',  transactionDate: '2025-05-05', type: 'INCOME',  category: '股利',   amount: '8400',   description: '0050配息',     createdAt: '2025-05-05T00:00:00Z' },
  { id: '6',  transactionDate: '2025-05-02', type: 'EXPENSE', category: '交通',   amount: '1800',   description: null,           createdAt: '2025-05-02T00:00:00Z' },
  { id: '7',  transactionDate: '2025-04-25', type: 'INCOME',  category: '薪資',   amount: '65000',  description: '四月薪資',     createdAt: '2025-04-25T00:00:00Z' },
  { id: '8',  transactionDate: '2025-04-18', type: 'EXPENSE', category: '保險',   amount: '12000',  description: '壽險年繳',     createdAt: '2025-04-18T00:00:00Z' },
]

export const useCashflowStore = defineStore('cashflow', () => {
  const cashflows = ref<CashflowDto[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const filterYear = ref(new Date().getFullYear())
  const filterMonth = ref(new Date().getMonth() + 1)

  const monthlyIncome = computed(() =>
    cashflows.value
      .filter(c => c.type === 'INCOME')
      .reduce((sum, c) => sum + parseFloat(c.amount), 0)
  )
  const monthlyExpense = computed(() =>
    cashflows.value
      .filter(c => c.type === 'EXPENSE')
      .reduce((sum, c) => sum + parseFloat(c.amount), 0)
  )
  const monthlyInvest = computed(() =>
    cashflows.value
      .filter(c => c.type === 'INVEST')
      .reduce((sum, c) => sum + parseFloat(c.amount), 0)
  )
  const netCashflow = computed(() => monthlyIncome.value - monthlyExpense.value - monthlyInvest.value)

  const categoryBreakdown = computed(() => {
    const map = new Map<string, number>()
    cashflows.value
      .filter(c => c.type === 'EXPENSE')
      .forEach(c => {
        map.set(c.category, (map.get(c.category) ?? 0) + parseFloat(c.amount))
      })
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount)
  })

  async function fetchCashflows() {
    loading.value = true
    error.value = null
    try {
      // TODO: replace with API call
      cashflows.value = MOCK_CASHFLOWS
    } finally {
      loading.value = false
    }
  }

  async function createCashflow(_req: CreateCashflowRequest) {
    // TODO: POST /api/v1/cashflows
    console.log('createCashflow — API not connected yet')
  }

  return {
    cashflows, loading, error, filterYear, filterMonth,
    monthlyIncome, monthlyExpense, monthlyInvest, netCashflow, categoryBreakdown,
    fetchCashflows, createCashflow,
  }
})
