---
applyTo: "frontend/**/*.{vue,ts}"
---

# Vue 3 前端編碼規範

## 基本原則

1. **一律使用 `<script setup lang="ts">`**，禁止 Options API
2. **元件不能直接呼叫 axios**，必須透過 Pinia store 的 action
3. **型別從 `@/api/types.ts` import**，不得在元件或 store 中定義 `any`
4. **非同步操作必須有 loading + error 狀態**

## 元件結構順序

```vue
<script setup lang="ts">
// 1. 外部套件 import
import { ref, computed, onMounted } from 'vue'
import type { Trade } from '@/api/types'

// 2. 本地元件 import
import TradeTable from '@/components/trades/TradeTable.vue'

// 3. props / emits 定義
const props = defineProps<{ symbol: string }>()
const emit = defineEmits<{ created: [trade: Trade] }>()

// 4. stores / composables
const tradesStore = useTradesStore()
const { formatCurrency } = useFormatters()

// 5. reactive state（元件私有）
const showForm = ref(false)
const selectedId = ref<number | null>(null)

// 6. computed
const filteredTrades = computed(() =>
  tradesStore.trades.filter(t => t.symbol === props.symbol)
)

// 7. lifecycle
onMounted(() => tradesStore.fetchTrades())

// 8. methods / event handlers
async function handleDelete(id: number) { ... }
</script>

<template>
  <!-- 單一根元素或 Fragment 均可 -->
</template>
```

## Pinia Store 規範

```typescript
// defineStore 必須用 Setup Stores 風格（函式式）
export const useTradesStore = defineStore('trades', () => {
  // state 用 ref
  const items = ref<Trade[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // getters 用 computed
  const buyOnly = computed(() => items.value.filter(t => t.tradeType === 'BUY'))

  // actions 是 async 函式
  async function fetchAll(page = 1) {
    loading.value = true
    error.value = null
    try {
      const res = await apiClient.get<PaginatedResponse<Trade>>('/trades', { params: { page } })
      items.value = res.data.data
    } catch (e) {
      error.value = e instanceof Error ? e.message : '載入失敗'
    } finally {
      loading.value = false
    }
  }

  return { items, loading, error, buyOnly, fetchAll }
})
```

## TypeScript 型別規範

```typescript
// ✅ 後端 NUMERIC 欄位傳來是 string，接收時用 string 型別
export interface Trade {
  id: number
  symbol: string
  quantity: string   // NUMERIC from backend
  price: string      // NUMERIC from backend
  tradeDate: string  // ISO date string
}

// ✅ 計算時才轉 Number
const total = Number(trade.quantity) * Number(trade.price)

// ❌ 不得這樣定義
const data: any = await fetch(...)
```

## 模板規範

```vue
<!-- ✅ 條件渲染的三種必要狀態 -->
<div v-if="store.loading">載入中...</div>
<div v-else-if="store.error" class="text-red-500">{{ store.error }}</div>
<template v-else>
  <!-- 實際內容 -->
</template>

<!-- ✅ 列表一定要有唯一 key -->
<tr v-for="trade in trades" :key="trade.id">

<!-- ✅ emit 事件命名用 camelCase，模板用 kebab-case -->
<!-- 元件內：emit('itemCreated', item) -->
<!-- 模板內：@item-created="handler" -->
```

## ECharts 使用規範

```typescript
// ✅ 按需 import，不要全量
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, PieChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, GridComponent, LegendComponent } from 'echarts/components'

use([CanvasRenderer, LineChart, PieChart, TitleComponent, TooltipComponent, GridComponent, LegendComponent])

// ✅ Option 型別要標注
import type { ComposeOption } from 'echarts/core'
import type { LineSeriesOption } from 'echarts'
type EChartsOption = ComposeOption<LineSeriesOption | ...>

const option = ref<EChartsOption>({ ... })
```

## 命名規範

- Component 檔名：PascalCase（`TradeTable.vue`）
- View 檔名：PascalCase（`TradeList.vue`）
- Composable：`useXxx.ts`（`usePortfolio.ts`）
- Store：`useXxxStore`（`useTradesStore`）
- 事件 handler：`handleXxx`（`handleDelete`, `handleSubmit`）

## 禁止事項

- Options API（`export default { data() {...} }`）
- 在 `<template>` 中直接 `fetch` 或 `axios` 呼叫
- 型別定義為 `any`
- `v-for` 缺少 `:key`
- 直接修改 props（需要用 emit 或 store）
