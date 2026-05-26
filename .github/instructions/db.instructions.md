---
applyTo: "backend/internal/db/**/*.sql"
---

# PostgreSQL / sqlc 編碼規範

## 型別規則（強制）

| 用途 | 型別 | 禁止使用 |
|---|---|---|
| 主鍵 | `BIGSERIAL PRIMARY KEY` | INT, SERIAL |
| 時間戳記 | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | TIMESTAMP |
| 金額（台幣） | `NUMERIC(15,2)` | FLOAT, DOUBLE |
| 價格 | `NUMERIC(15,4)` 或 `NUMERIC(12,4)` | FLOAT |
| 數量/股數 | `NUMERIC(15,4)` | INT（支援零股） |
| 短字串 | `VARCHAR(N)` | CHAR |
| 長文字 | `TEXT` | VARCHAR(10000) |
| 布林 | `BOOLEAN NOT NULL DEFAULT FALSE` | TINYINT |

## 命名規則

```sql
-- Table：複數小寫 snake_case
CREATE TABLE price_history (...)

-- Column：單數小寫 snake_case
trade_date, avg_cost, adj_close

-- Index：idx_{table}_{column(s)}
CREATE INDEX idx_trades_symbol ON trades (symbol, market);

-- Unique Index：
CREATE UNIQUE INDEX idx_price_history_uniq ON price_history (symbol, market, date);

-- Check Constraint（建議命名）
CONSTRAINT trades_market_check CHECK (market IN ('TW', 'US', 'CRYPTO'))
```

## Migration 規範

### Up Migration
```sql
-- 必須用 IF NOT EXISTS 讓 migration 冪等
CREATE TABLE IF NOT EXISTS trades (
    id          BIGSERIAL PRIMARY KEY,
    symbol      VARCHAR(20) NOT NULL,
    market      VARCHAR(10) NOT NULL
                    CHECK (market IN ('TW', 'US', 'CRYPTO')),
    trade_date  DATE NOT NULL,
    trade_type  VARCHAR(10) NOT NULL
                    CHECK (trade_type IN ('BUY', 'SELL')),
    quantity    NUMERIC(15,4) NOT NULL CHECK (quantity > 0),
    price       NUMERIC(15,4) NOT NULL CHECK (price > 0),
    fee         NUMERIC(10,2) NOT NULL DEFAULT 0,
    tax         NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(15,2) NOT NULL,
    cost_method  VARCHAR(10) NOT NULL DEFAULT 'AVG'
                    CHECK (cost_method IN ('AVG', 'FIFO')),
    note        TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 每個 table 必須同時建立必要的 index
CREATE INDEX IF NOT EXISTS idx_trades_symbol_market ON trades (symbol, market);
CREATE INDEX IF NOT EXISTS idx_trades_date ON trades (trade_date DESC);
```

### Down Migration
```sql
-- 按相反順序 DROP，使用 IF EXISTS
DROP INDEX IF EXISTS idx_trades_date;
DROP INDEX IF EXISTS idx_trades_symbol_market;
DROP TABLE IF EXISTS trades;
```

## sqlc 查詢規範

### 命名格式
```sql
-- name: CreateXxx :one       -- INSERT RETURNING 單筆
-- name: GetXxxByID :one      -- SELECT 單筆
-- name: ListXxxs :many       -- SELECT 多筆
-- name: UpdateXxx :one       -- UPDATE RETURNING
-- name: UpdateXxxField :exec -- UPDATE 無需回傳
-- name: DeleteXxx :exec      -- DELETE
-- name: UpsertXxx :one       -- INSERT ON CONFLICT DO UPDATE
-- name: CountXxxs :one       -- COUNT 查詢
```

### 嚴格禁止 SELECT *
```sql
-- ❌ 禁止
SELECT * FROM trades WHERE id = $1;

-- ✅ 明確列出所有需要的欄位
SELECT
    id, symbol, market, trade_date, trade_type,
    quantity, price, fee, tax, total_amount,
    cost_method, note, created_at
FROM trades
WHERE id = $1;
```

### 分頁查詢
```sql
-- name: ListTrades :many
SELECT
    id, symbol, market, trade_date, trade_type,
    quantity, price, fee, tax, total_amount, note, created_at
FROM trades
ORDER BY trade_date DESC, id DESC
LIMIT $1 OFFSET $2;

-- name: CountTrades :one
SELECT COUNT(*) FROM trades;
```

### Upsert 範本
```sql
-- name: UpsertPortfolio :one
INSERT INTO portfolios (
    symbol, market, quantity, avg_cost, total_cost, realized_pnl, last_price, updated_at
) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
ON CONFLICT (symbol, market)
DO UPDATE SET
    quantity     = EXCLUDED.quantity,
    avg_cost     = EXCLUDED.avg_cost,
    total_cost   = EXCLUDED.total_cost,
    realized_pnl = portfolios.realized_pnl + EXCLUDED.realized_pnl,
    last_price   = EXCLUDED.last_price,
    updated_at   = NOW()
RETURNING
    id, symbol, market, quantity, avg_cost, total_cost, realized_pnl, last_price, updated_at;
```

## 重要索引規劃

```sql
-- trades 最常見的查詢模式
CREATE INDEX idx_trades_symbol_market ON trades (symbol, market);
CREATE INDEX idx_trades_date ON trades (trade_date DESC);

-- price_history 回測查詢（最重要，必須有）
CREATE UNIQUE INDEX idx_price_history_symbol_market_date
    ON price_history (symbol, market, date DESC);

-- 時間序列查詢
CREATE INDEX idx_assets_snapshot_date ON assets (snapshot_date DESC);
CREATE INDEX idx_cashflows_date ON cashflows (flow_date DESC);
```

## 財務計算常用查詢

```sql
-- 計算某股票平均成本（用於 portfolio 重建）
SELECT
    SUM(CASE WHEN trade_type = 'BUY' THEN quantity ELSE -quantity END) AS net_qty,
    SUM(CASE WHEN trade_type = 'BUY' THEN quantity * price ELSE 0 END) /
    NULLIF(SUM(CASE WHEN trade_type = 'BUY' THEN quantity ELSE 0 END), 0) AS avg_cost
FROM trades
WHERE symbol = $1 AND market = $2;
```
