# DB Migration 規範

## 序號規則
```
000001_init_schema.up.sql
000001_init_schema.down.sql
000002_add_cashflows.up.sql
...
```

## 型別對照表

| 用途 | PostgreSQL 型別 | 禁止使用 |
|---|---|---|
| 主鍵 | `BIGSERIAL PRIMARY KEY` | INT |
| 時間戳記 | `TIMESTAMPTZ NOT NULL DEFAULT NOW()` | TIMESTAMP |
| 金額 | `NUMERIC(15,2)` | FLOAT |
| 價格 | `NUMERIC(15,4)` | FLOAT |
| 股數 | `NUMERIC(15,4)` | INT |

## Up Migration 模板

```sql
CREATE TABLE IF NOT EXISTS {table_name} (
    id         BIGSERIAL PRIMARY KEY,
    -- 業務欄位 ...
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_{table}_{col} ON {table} ({col} DESC);
```

## Down Migration 模板

```sql
DROP INDEX  IF EXISTS idx_{table}_{col};
DROP TABLE  IF EXISTS {table_name};
```

## 測試指令

```bash
# 套用
migrate -path backend/internal/db/migrations -database "${DATABASE_URL}" up
# 回滾
migrate -path backend/internal/db/migrations -database "${DATABASE_URL}" down 1
# 確認冪等（再次套用應成功）
migrate -path backend/internal/db/migrations -database "${DATABASE_URL}" up
```
