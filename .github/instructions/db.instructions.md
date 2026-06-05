---
applyTo: "src/PFM.Infrastructure/Persistence/**/*.cs"
---

# PostgreSQL / EF Core 編碼規範

## 型別規則（強制）

| 用途 | PostgreSQL 型別 | EF Core Fluent API |
|---|---|---|
| 主鍵 | `BIGSERIAL` | `UseIdentityAlwaysColumn()` |
| 時間戳記 | `TIMESTAMPTZ` | `HasColumnType("timestamptz")` |
| 金額（台幣） | `NUMERIC(15,2)` | `HasPrecision(15, 2)` |
| 價格 | `NUMERIC(15,4)` | `HasPrecision(15, 4)` |
| 數量/股數 | `NUMERIC(15,4)` | `HasPrecision(15, 4)` |
| 短字串 | `VARCHAR(N)` | `HasMaxLength(N)` |
| 長文字 | `TEXT` | `HasColumnType("text")` |
| 布林 | `BOOLEAN` | `IsRequired()` + default |

## 命名規則

```csharp
// Table：複數小寫 snake_case
builder.ToTable("price_history");

// Column：單數小寫 snake_case
builder.Property(t => t.TradeDate).HasColumnName("trade_date");

// Index：idx_{table}_{column(s)}
builder.HasIndex(t => new { t.Symbol, t.Market, t.Date })
       .HasDatabaseName("idx_price_history_symbol_market_date")
       .IsUnique();
```

## Entity Configuration 規範

每個 Aggregate/Entity 一個獨立的 Configuration 檔案：

```csharp
// PFM.Infrastructure/Persistence/Configurations/TradeConfiguration.cs
public class TradeConfiguration : IEntityTypeConfiguration<Trade>
{
    public void Configure(EntityTypeBuilder<Trade> builder)
    {
        builder.ToTable("trades");

        // PK — BIGSERIAL
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id)
               .HasColumnName("id")
               .UseIdentityAlwaysColumn();

        // Value Objects — Owned Entity
        builder.OwnsOne(t => t.Symbol, s =>
        {
            s.Property(x => x.Value)
             .HasColumnName("symbol")
             .HasMaxLength(20)
             .IsRequired();
        });

        builder.OwnsOne(t => t.Price, p =>
        {
            p.Property(x => x.Amount)
             .HasColumnName("price")
             .HasPrecision(15, 4)
             .IsRequired();
        });

        // Timestamps
        builder.Property(t => t.CreatedAt)
               .HasColumnName("created_at")
               .HasColumnType("timestamptz")
               .IsRequired();

        // Indexes
        builder.HasIndex(t => new { t.Symbol, t.Market })
               .HasDatabaseName("idx_trades_symbol_market");
        builder.HasIndex(t => t.TradeDate)
               .HasDatabaseName("idx_trades_trade_date");
    }
}
```

## Migration 規範

### 工作流程
```bash
# 1. 修改 Entity 或 Configuration
# 2. 產生 Migration
dotnet ef migrations add {MigrationName} \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API

# 3. 套用
dotnet ef database update \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API

# 4. 若要回滾
dotnet ef migrations remove \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API
```

### Migration 命名慣例
```
InitSchema          ← 初始建立
AddPortfolioTable   ← 新增 table
AddSymbolTypeColumn ← 新增欄位
AddPriceHistoryIndex ← 新增 index
```

### 產生的 Migration 必須檢查
- 時間欄位確認為 `timestamptz`（非 `timestamp with time zone` 預設）
- NUMERIC 精度正確
- Index 有正確命名

## DbContext 規範

```csharp
// PFM.Infrastructure/Persistence/PfmDbContext.cs
public class PfmDbContext : DbContext
{
    public DbSet<Trade> Trades => Set<Trade>();
    public DbSet<Portfolio> Portfolios => Set<Portfolio>();
    public DbSet<PriceHistory> PriceHistories => Set<PriceHistory>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // 自動掃描同 Assembly 的所有 IEntityTypeConfiguration<T>
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(PfmDbContext).Assembly);
    }
}
```

## Query 規範

```csharp
// ✅ 明確 Include，禁止 lazy loading
var trades = await _context.Trades
    .Include(t => t.Portfolio)
    .Where(t => t.Symbol == symbol)
    .OrderByDescending(t => t.TradeDate)
    .AsNoTracking()   // 查詢用 AsNoTracking()
    .ToListAsync(ct);

// ✅ 分頁
var pagedResult = await query
    .Skip((page - 1) * limit)
    .Take(limit)
    .ToListAsync(ct);

// ❌ 禁止 lazy loading（未明確 Include 就存取導覽屬性）
var portfolio = trade.Portfolio; // 若未 Include，會拋出 NullReferenceException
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
