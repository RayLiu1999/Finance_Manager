import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { GoalDto, CreateGoalRequest, GoalStatus } from '@/api/types'

const MOCK_GOALS: GoalDto[] = [
  {
    id: '1', name: '緊急備用金', targetAmount: '300000', currentAmount: '240000',
    targetDate: '2025-12-31', status: 'ACTIVE', progressPct: '80', note: '6個月生活費',
    createdAt: '2025-01-01T00:00:00Z',
  },
  {
    id: '2', name: '換車基金', targetAmount: '600000', currentAmount: '180000',
    targetDate: '2027-06-30', status: 'ACTIVE', progressPct: '30', note: null,
    createdAt: '2025-01-01T00:00:00Z',
  },
  {
    id: '3', name: '出國旅遊', targetAmount: '80000', currentAmount: '80000',
    targetDate: '2025-07-01', status: 'COMPLETED', progressPct: '100', note: '日本兩週',
    createdAt: '2024-06-01T00:00:00Z',
  },
  {
    id: '4', name: '房屋頭期款', targetAmount: '3000000', currentAmount: '450000',
    targetDate: '2030-01-01', status: 'ACTIVE', progressPct: '15', note: '台北市 20%',
    createdAt: '2025-01-01T00:00:00Z',
  },
]

export const useGoalsStore = defineStore('goals', () => {
  const goals = ref<GoalDto[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const filterStatus = ref<GoalStatus | 'ALL'>('ALL')

  const filteredGoals = computed(() => {
    if (filterStatus.value === 'ALL') return goals.value
    return goals.value.filter(g => g.status === filterStatus.value)
  })

  const activeCount = computed(() => goals.value.filter(g => g.status === 'ACTIVE').length)
  const completedCount = computed(() => goals.value.filter(g => g.status === 'COMPLETED').length)
  const totalTarget = computed(() =>
    goals.value.reduce((sum, g) => sum + parseFloat(g.targetAmount), 0)
  )
  const totalCurrent = computed(() =>
    goals.value.reduce((sum, g) => sum + parseFloat(g.currentAmount), 0)
  )

  async function fetchGoals() {
    loading.value = true
    error.value = null
    try {
      // TODO: replace with API call
      goals.value = MOCK_GOALS
    } finally {
      loading.value = false
    }
  }

  async function createGoal(_req: CreateGoalRequest) {
    // TODO: POST /api/v1/goals
    console.log('createGoal — API not connected yet')
  }

  return {
    goals, loading, error, filterStatus,
    filteredGoals, activeCount, completedCount, totalTarget, totalCurrent,
    fetchGoals, createGoal,
  }
})
