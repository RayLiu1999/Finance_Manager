---
mode: agent
description: >
  新增 EF Core Migration（新增/修改 Table、欄位、Index）。
  使用時請描述：要新增或修改的 Schema 內容。
---

# 新增 EF Core Migration

請依據以下需求，完成完整的 EF Core Migration 流程：

**需求描述**：$PLACEHOLDER_DESCRIPTION

---

## 你需要依序完成以下步驟

### 1. 修改或新增 Entity
```csharp
// src/PFM.Domain/Aggregates/{Resource}/{Resource}.cs
// 新增欄位、導覽屬性、或 Value Object
```

### 2. 修改 Entity Configuration
在 `src/PFM.Infrastructure/Persistence/Configurations/{Resource}Configuration.cs`：
```csharp
public class {Resource}Configuration : IEntityTypeConfiguration<{Resource}>
{
    public void Configure(EntityTypeBuilder<{Resource}> builder)
    {
        builder.ToTable("{table_name}");

        // 型別規則：
        builder.Property(x => x.Field)
               .HasColumnName("field_name")
               .HasColumnType("timestamptz")  // 時間戳記
               // .HasPrecision(15, 2)         // 金額
               // .HasPrecision(15, 4)         // 價格/數量
               // .HasMaxLength(20)            // 字串
               .IsRequired();

        // 新增 Index
        builder.HasIndex(x => x.Field)
               .HasDatabaseName("idx_{table}_{column}");
    }
}
```

### 3. 若是全新的 Table，需在 DbContext 新增 DbSet
```csharp
// src/PFM.Infrastructure/Persistence/PfmDbContext.cs
public DbSet<{Resource}> {Resources} => Set<{Resource}>();
```

### 4. 執行 Migration
```bash
dotnet ef migrations add {MigrationName} \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API
```

Migration 命名規則：
- 新增 Table：`Add{Resource}Table`
- 新增欄位：`Add{Field}To{Resource}`
- 新增 Index：`Add{Resource}{Column}Index`

### 5. 驗證產生的 Migration 檔
確認以下型別對映：
- 時間欄位型別為 `"timestamptz"` ✅
- BIGSERIAL 有 `NpgsqlValueGenerationStrategy.IdentityAlwaysColumn` ✅
- 金額欄位精度正確 ✅

### 6. 套用到資料庫
```bash
dotnet ef database update \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API
```

---

## 強制規範

| 用途 | EF Core 設定 |
|---|---|
| 主鍵 | `UseIdentityAlwaysColumn()` |
| 時間戳記 | `HasColumnType("timestamptz")` |
| 金額 | `HasPrecision(15, 2)` |
| 價格 | `HasPrecision(15, 4)` |
| 字串 | `HasMaxLength(N)` |

- **禁止手寫 SQL Migration**，一律用 `dotnet ef migrations add`
- Table 命名：複數小寫 snake_case
- Column 命名：單數小寫 snake_case
- Index 命名：`idx_{table}_{column(s)}`
