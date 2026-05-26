---
mode: agent
description: >
  新增一個 Vue 3 頁面或可複用元件，包含 Pinia store、TypeScript 型別、路由設定。
  使用時請描述：頁面/元件名稱、顯示的資料、需要的操作（新增/編輯/刪除）。
---

# 新增 Vue 3 頁面或元件

請依據以下資訊，建立完整的 Vue 3 前端模組：

**任務描述**：$PLACEHOLDER_DESCRIPTION

---

## 你需要依序完成以下步驟

### 1. 確認後端 API 格式
先確認對應的後端 API 是否已存在，了解 response 欄位格式：
- 查看 `backend/internal/api/` 確認端點
- 對照 `frontend/src/api/types.ts` 確認型別是否已存在

### 2. 更新 TypeScript 型別（若需要）
在 `frontend/src/api/types.ts` 新增或補充：
- 對應後端 Response 的 interface（snake_case → camelCase 轉換）
- Request 的 interface
- 分頁型別使用已有的 `PaginatedResponse<T>`

### 3. 更新或新增 Pinia Store
在 `frontend/src/stores/` 新增或更新：
- `state`：資料列表、loading、error
- `getters`（computed）：衍生計算（如過濾、排序、彙總）
- `actions`：fetchXxx、createXxx、updateXxx、deleteXxx

### 4. 建立 View 頁面（若是路由頁面）
在 `frontend/src/views/` 新增：
- 必須有 loading / error / empty state 三種狀態處理
- 使用 `onMounted` 觸發 store action 載入資料

### 5. 建立子元件（若需要拆分）
在 `frontend/src/components/` 依功能分資料夾：
- forms/：表單元件
- charts/：圖表元件
- common/：通用 UI 元件

### 6. 新增路由（若是新頁面）
在 `frontend/src/router/index.ts` 使用 lazy loading：
```typescript
{ path: '/xxx', component: () => import('@/views/Xxx.vue'), name: 'xxx' }
```

---

## 強制規範

- 一律用 `<script setup lang="ts">`
- 所有 API 呼叫透過 Pinia store
- 型別從 `@/api/types.ts` import，不得用 `any`
- 非同步操作必須有 `loading` 和 `error` 狀態
- 數值格式化使用 `useFormatters()` composable
- ECharts 需要的圖表類型按需 import（不要全量 import）
