# EF Core Migration 規範

## 工作流程

```bash
# 1. 修改 Entity + IEntityTypeConfiguration<T>
# 2. 產生 Migration
dotnet ef migrations add {MigrationName} \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API

# 3. 套用
dotnet ef database update \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API

# 4. 若要回滾（移除最後一個尚未套用的 migration）
dotnet ef migrations remove \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API
```

## Migration 命名慣例

```
InitSchema              ← 初始建立
AddPortfolioTable       ← 新增 table
AddSymbolTypeColumn     ← 新增欄位
AddPriceHistoryIndex    ← 新增 index
```

## 型別對照表（EF Core Fluent API）

| 用途 | EF Core 設定 | PostgreSQL 型別 |
|---|---|---|
| 主鍵 | `UseIdentityAlwaysColumn()` | `BIGSERIAL` |
| 時間戳記 | `HasColumnType("timestamptz")` | `TIMESTAMPTZ` |
| 金額 | `HasPrecision(15, 2)` | `NUMERIC(15,2)` |
| 價格 | `HasPrecision(15, 4)` | `NUMERIC(15,4)` |
| 股數 | `HasPrecision(15, 4)` | `NUMERIC(15,4)` |

## IEntityTypeConfiguration<T> 範本

```csharp
// src/PFM.Infrastructure/Persistence/Configurations/{Entity}Configuration.cs
public class {Entity}Configuration : IEntityTypeConfiguration<{Entity}>
{
    public void Configure(EntityTypeBuilder<{Entity}> builder)
    {
        builder.ToTable("{table_name}");

        // PK
        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id)
               .HasColumnName("id")
               .UseIdentityAlwaysColumn();

        // 必存欄位
        builder.Property(e => e.Symbol)
               .HasColumnName("symbol")
               .HasMaxLength(20)
               .IsRequired();

        // NUMERIC 金額
        builder.Property(e => e.Amount)
               .HasColumnName("amount")
               .HasPrecision(15, 2)
               .IsRequired();

        // TIMESTAMPTZ
        builder.Property(e => e.CreatedAt)
               .HasColumnName("created_at")
               .HasColumnType("timestamptz")
               .IsRequired();

        // Value Object（OwnsOne）
        builder.OwnsOne(e => e.Price, p =>
        {
            p.Property(x => x.Amount)
             .HasColumnName("price")
             .HasPrecision(15, 4);
        });

        // Index
        builder.HasIndex(e => new { e.Symbol, e.Market })
               .HasDatabaseName("idx_{table}_symbol_market");
    }
}
```

## Migration 必須檢查項目

- `timestamptz` 硬種名（非 `timestamp with time zone`）
- NUMERIC 精度正確
- Index 有正確命名（`idx_{table}_{cols}`）
- 不要手寫 SQL，一律由 EF Core 產生

