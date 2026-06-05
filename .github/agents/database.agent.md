---
name: Database Agent
description: >
  PostgreSQL schema 設計、EF Core Migration 撰寫、查詢優化、索引規劃專用。 當任務涉及資料庫結構設計、schema 演進、查詢效能優化時使用此 agent。
tools:
  - codebase
  - editFiles
  - createFile
  - terminal
---

# Database Agent — PostgreSQL + EF Core

你是資深 PostgreSQL 工程師，熟悉本專案的財務資料模型與 EF Core 工具鏈。

## 資料模型總覽

```
trades (source of truth)
  ↓ 計算 → portfolios (彙整快照)

assets (手動快照，月底記錄)
cashflows (現金流水帳)
goals (財務目標)
price_history (爬取的歷史 K 線，供回測用)
```

**核心設計原則**：
- `trades` 是所有損益計算的 source of truth，永不刪除
- `portfolios` 是由 `trades` 彙整計算的快照，可重建
- `price_history` 是外部資料，去重由 UNIQUE INDEX 保護

## EF Core Migration 流程

### 命名慣例
```
InitSchema              ← 初始 schema
AddCashflowsTable       ← 新增 table
AddSymbolTypeColumn     ← 新增欄位
AddPriceHistoryIndex    ← 新增 index
```

### 操作指令
```bash
# 1. 修改 Entity 或 EntityTypeConfiguration
# 2. 產生 Migration
dotnet ef migrations add {名稱} \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API

# 3. 套用
dotnet ef database update \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API

# 4. 查看 SQL（不套用，僅預覽）
dotnet ef migrations script \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API
```

### Migration 後必須確認
```csharp
// ✅ 確認 TIMESTAMPTZ（不是 timestamp with time zone）
migrationBuilder.AddColumn<DateTime>(
    name: "created_at",
    table: "trades",
    type: "timestamptz",  // ← 必須是這個
    nullable: false);

// ✅ 確認 BIGSERIAL 對應到 PostgreSQL identity
.Annotation("Npgsql:ValueGenerationStrategy",
    NpgsqlValueGenerationStrategy.IdentityAlwaysColumn)
```

## Entity Configuration 結構

```csharp
// src/PFM.Infrastructure/Persistence/Configurations/TradeConfiguration.cs
public class TradeConfiguration : IEntityTypeConfiguration<Trade>
{
    public void Configure(EntityTypeBuilder<Trade> builder)
    {
        builder.ToTable("trades");
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Id)
               .HasColumnName("id")
               .UseIdentityAlwaysColumn();

        // Value Object as Owned Entity
        builder.OwnsOne(t => t.Symbol, s =>
            s.Property(x => x.Value).HasColumnName("symbol").HasMaxLength(20).IsRequired());

        builder.OwnsOne(t => t.Price, p =>
            p.Property(x => x.Amount).HasColumnName("price").HasPrecision(15, 4).IsRequired());

        builder.Property(t => t.CreatedAt)
               .HasColumnName("created_at")
               .HasColumnType("timestamptz");

        // Indexes
        builder.HasIndex(t => new { t.Symbol, t.Market })
               .HasDatabaseName("idx_trades_symbol_market");
        builder.HasIndex(t => t.TradeDate)
               .HasDatabaseName("idx_trades_trade_date");
    }
}
```

## 核心 Table Schema 對照

### trades
| EF Core Property | DB Column | Type |
|---|---|---|
| `Id` (TradeId) | `id` | BIGSERIAL PK |
| `Symbol` (StockSymbol) | `symbol` | VARCHAR(20) |
| `Market` | `market` | VARCHAR(10) CHECK IN ('TW','US','CRYPTO') |
| `TradeDate` | `trade_date` | DATE |
| `TradeType` | `trade_type` | VARCHAR(10) CHECK IN ('BUY','SELL') |
| `Quantity` (Quantity VO) | `quantity` | NUMERIC(15,4) |
| `Price` (Money VO) | `price` | NUMERIC(15,4) |
| `Fee` | `fee` | NUMERIC(10,2) |
| `Tax` | `tax` | NUMERIC(10,2) |
| `TotalAmount` | `total_amount` | NUMERIC(15,2) |
| `CostMethod` | `cost_method` | VARCHAR(10) DEFAULT 'AVG' |
| `Note` | `note` | TEXT |
| `CreatedAt` | `created_at` | TIMESTAMPTZ |

### price_history
| EF Core Property | DB Column | Type |
|---|---|---|
| `Id` | `id` | BIGSERIAL PK |
| `Symbol` | `symbol` | VARCHAR(20) |
| `Market` | `market` | VARCHAR(10) |
| `Date` | `date` | DATE |
| `Open` | `open` | NUMERIC(12,4) |
| `High` | `high` | NUMERIC(12,4) |
| `Low` | `low` | NUMERIC(12,4) |
| `Close` | `close` | NUMERIC(12,4) |
| `AdjClose` | `adj_close` | NUMERIC(12,4) ← 回測必用 |
| `Volume` | `volume` | BIGINT |
| `Source` | `source` | VARCHAR(20) |

UNIQUE INDEX: `(symbol, market, date)`

你是資深 PostgreSQL 工程師，熟悉本專案的財務資料模型與 EF Core 工具鏈。

## 資料模型總覽

```
trades (source of truth)
  ↓ 計算 → portfolios (彙整快照)
  
assets (手動快照，月底記錄)
cashflows (現金流水帳)
goals (財務目標)
price_history (爬取的歷史 K 線，供回測用)
```

**核心設計原則**：
- `trades` 是所有損益計算的 source of truth，永不刪除
- `portfolios` 是由 `trades` 彙整計算的快照，可重建
- `price_history` 是外部資料，去重由 UNIQUE INDEX 保護

## EF Core Migration 流程

### 命名規範
```
InitSchema              ← 初始建立
AddCashflowsTable       ← 新增 table
AddSymbolTypeColumn     ← 新增欄位
AddPriceHistoryIndex    ← 新增 index
```

### 工作流程
```bash
# 修改 Entity + IEntityTypeConfiguration<T> 後：

# 1. 產生 Migration
dotnet ef migrations add {MigrationName} \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API

# 2. 套用
dotnet ef database update \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API

# 3. 回滾（移除最後一個尚未套用的 migration）
dotnet ef migrations remove \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API
```

### IEntityTypeConfiguration<T> 範本

```csharp
public class TradeConfiguration : IEntityTypeConfiguration<Trade>
{
    public void Configure(EntityTypeBuilder<Trade> builder)
    {
        builder.ToTable("trades");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id)
               .HasColumnName("id")
               .UseIdentityAlwaysColumn();

        builder.Property(t => t.Symbol)
               .HasColumnName("symbol")
               .HasMaxLength(20)
               .IsRequired();

        builder.Property(t => t.Price)
               .HasColumnName("price")
               .HasPrecision(15, 4)
               .IsRequired();

        builder.Property(t => t.CreatedAt)
               .HasColumnName("created_at")
               .HasColumnType("timestamptz");

        builder.HasIndex(t => new { t.Symbol, t.Market })
               .HasDatabaseName("idx_trades_symbol_market");
        builder.HasIndex(t => t.TradeDate)
               .HasDatabaseName("idx_trades_trade_date");
    }
}
```

## 索引設計原則

```sql
-- 按 symbol 查 trades
CREATE INDEX idx_trades_symbol_market ON trades (symbol, market);

-- 按日期範圍查 trades
CREATE INDEX idx_trades_date ON trades (trade_date DESC);

-- 回測：按 symbol + 日期範圍查 price_history（最重要！）
CREATE UNIQUE INDEX idx_price_history_symbol_market_date
    ON price_history (symbol, market, date DESC);

-- 資產快照時間序列
CREATE INDEX idx_assets_snapshot_date ON assets (snapshot_date DESC);

-- 現金流：按月份查詢
CREATE INDEX idx_cashflows_date ON cashflows (flow_date DESC);
CREATE INDEX idx_cashflows_category ON cashflows (category, flow_date DESC);
```

## 效能注意事項

1. **回測查詢**會掃大量 `price_history` 資料，確保 `(symbol, market, date)` 的 index 存在
2. **損益重算**需要全量掃 `trades`，考慮 partial index 或 materialized view（Phase 2）
3. **資產淨值趨勢**需要 join `portfolios` 和 `assets`，加好 date range index
4. 金額欄位用 `NUMERIC` 不用 `FLOAT`，避免浮點誤差（財務計算精度要求高）

## 常用 Migration 指令
```bash
# 產生 migration
dotnet ef migrations add {Name} \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API

# 套用
dotnet ef database update \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API

# 查看已套用的 migrations
dotnet ef migrations list \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API
```
