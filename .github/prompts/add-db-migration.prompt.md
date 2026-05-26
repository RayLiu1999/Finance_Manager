---
mode: agent
description: >
  新增 PostgreSQL migration 檔案（up + down），含適當的索引與約束條件。
  使用時請描述：要做的 schema 變更（新增 table / 新增欄位 / 加索引）。
---

# 新增 Database Migration

請依據以下資訊，建立正確的 Migration 檔案：

**任務描述**：$PLACEHOLDER_DESCRIPTION

---

## 你需要依序完成以下步驟

### 1. 確認目前最大序號
查看 `backend/internal/db/migrations/` 目錄，找出最大的序號數字，新檔案序號加 1。

### 2. 建立 up migration
`backend/internal/db/migrations/{序號}_{描述}.up.sql`

**必須遵守的型別規則**：
- 時間戳記：`TIMESTAMPTZ NOT NULL DEFAULT NOW()`（**禁用 TIMESTAMP**）
- 主鍵：`BIGSERIAL PRIMARY KEY`
- 金額欄位：`NUMERIC(15,2)`
- 價格欄位：`NUMERIC(15,4)` 或 `NUMERIC(12,4)`
- 數量/股數：`NUMERIC(15,4)`
- 短字串：`VARCHAR(20)` / `VARCHAR(50)` / `VARCHAR(100)`
- 長文字：`TEXT`
- CHECK constraint：所有 enum-like 的欄位都要加 CHECK

**必須加的索引**：
- 常用於 WHERE 條件的欄位
- 常用於 ORDER BY 的欄位（加 DESC）
- 組合查詢欄位的複合 index
- UNIQUE 約束

### 3. 建立 down migration
`backend/internal/db/migrations/{序號}_{描述}.down.sql`

- 以相反順序 DROP TABLE / DROP INDEX / DROP COLUMN
- 使用 `IF EXISTS` 讓 down migration 冪等

### 4. 驗證 migration
```bash
# 測試 up
migrate -path backend/internal/db/migrations -database "${DATABASE_URL}" up

# 測試 down
migrate -path backend/internal/db/migrations -database "${DATABASE_URL}" down 1

# 再次 up（確認冪等性）
migrate -path backend/internal/db/migrations -database "${DATABASE_URL}" up
```

### 5. 若有新 table，更新 sqlc 查詢
在 `backend/internal/db/queries/` 新增對應的 SQL 查詢檔案，
然後執行 `sqlc generate` 產生 Go code。

---

## 命名規範

- Table：複數小寫 snake_case（`trades`, `price_history`）
- Index：`idx_{table}_{columns}`
- Unique index：`uniq_{table}_{columns}`（或直接用 `UNIQUE INDEX`）
- 動作描述：`add`, `create`, `drop`, `alter`, `rename`

## 範例 Migration 結構

```sql
-- 000003_add_symbol_type_to_trades.up.sql
ALTER TABLE trades
    ADD COLUMN symbol_type VARCHAR(20) NOT NULL DEFAULT 'stock'
        CHECK (symbol_type IN ('stock', 'etf', 'futures', 'options'));

CREATE INDEX idx_trades_symbol_type ON trades (symbol_type);
```

```sql
-- 000003_add_symbol_type_to_trades.down.sql
DROP INDEX IF EXISTS idx_trades_symbol_type;

ALTER TABLE trades
    DROP COLUMN IF EXISTS symbol_type;
```
