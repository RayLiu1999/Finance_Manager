# Vue Store 模板

## Setup Store 標準結構

```typescript
// stores/{resource}.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { apiClient } from '@/api/client'
import type { Resource, CreateResourceRequest, PaginatedResponse } from '@/api/types'

export const useResourceStore = defineStore('{resource}', () => {
  // ── State ──────────────────────────────────
  const items     = ref<Resource[]>([])
  const total     = ref(0)
  const loading   = ref(false)
  const error     = ref<string | null>(null)
  const current   = ref<Resource | null>(null)

  // ── Getters ────────────────────────────────
  const isEmpty = computed(() => !loading.value && items.value.length === 0)

  // ── Actions ────────────────────────────────
  async function fetchAll(page = 1, limit = 20) {
    loading.value = true
    error.value = null
    try {
      const res = await apiClient.get<PaginatedResponse<Resource>>('/resources', {
        params: { page, limit }
      })
      items.value = res.data.data
      total.value = res.data.meta.total
    } catch (e) {
      error.value = e instanceof Error ? e.message : '載入失敗'
    } finally {
      loading.value = false
    }
  }

  async function create(req: CreateResourceRequest): Promise<Resource> {
    const res = await apiClient.post<{ data: Resource }>('/resources', req)
    items.value.unshift(res.data.data)
    total.value++
    return res.data.data
  }

  async function remove(id: number): Promise<void> {
    await apiClient.delete(`/resources/${id}`)
    items.value = items.value.filter(i => i.id !== id)
    total.value--
  }

  return { items, total, loading, error, current, isEmpty, fetchAll, create, remove }
})
```

## View 模板

```vue
<script setup lang="ts">
import { onMounted } from 'vue'
import { useResourceStore } from '@/stores/{resource}'

const store = useResourceStore()
onMounted(() => store.fetchAll())
</script>

<template>
  <div>
    <div v-if="store.loading" class="py-12 text-center text-gray-400">載入中...</div>
    <div v-else-if="store.error" class="text-red-500">{{ store.error }}</div>
    <div v-else-if="store.isEmpty" class="py-12 text-center text-gray-400">尚無資料</div>
    <template v-else>
      <!-- 實際內容 -->
    </template>
  </div>
</template>
```
