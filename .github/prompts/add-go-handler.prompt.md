---
mode: agent
description: >
  新增一個完整的 Go API 端點（handler + domain + sqlc query）。
  使用時請描述：功能名稱、操作的資源名稱、HTTP 方法、需要的欄位。
---

# 新增 Go API Handler

請依據以下資訊，建立完整的 Go 後端 API 端點：

**任務描述**：$PLACEHOLDER_DESCRIPTION

---

## 你需要依序完成以下步驟

### 1. 確認現有結構
先確認以下檔案是否存在，了解目前的程式碼風格：
- `backend/internal/api/` — 確認現有 handler 寫法
- `backend/internal/domain/` — 確認現有 service 寫法
- `backend/internal/db/queries/` — 確認現有 sqlc 查詢

### 2. 撰寫 sqlc 查詢（如需要新查詢）
在 `backend/internal/db/queries/{resource}.sql` 新增：
```sql
-- name: {操作名} :one|:many|:exec
```
查詢後執行 `sqlc generate`。

### 3. 在 domain 層定義 Request/Response 型別與業務邏輯
- `backend/internal/domain/{resource}.go`
- **不得 import gin 或任何 HTTP 套件**
- 必須有對應的 unit test

### 4. 在 api 層新增 Handler
- `backend/internal/api/{resource}.go`
- 遵循 Handler 標準模板
- 使用 `c.ShouldBindJSON` 做 binding
- 使用 `handleServiceError` 做錯誤映射

### 5. 在 router 中注冊路由
- `backend/cmd/server/main.go` 或 routes 設定檔

---

## 強制規範

- `context.Context` 作為所有函式的第一個參數
- 錯誤用 `fmt.Errorf("操作: %w", err)` 包裝
- 日誌用 `slog.InfoContext(ctx, "message", "key", val)`
- Response 格式：`gin.H{"data": result}` 或 `gin.H{"data": items, "meta": {...}}`
- 業務錯誤碼格式：`RESOURCE_ACTION`（例如 `TRADE_NOT_FOUND`）
