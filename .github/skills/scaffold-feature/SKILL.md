---
name: scaffold-feature
description: >
  Scaffold a complete full-stack feature from scratch: DB migration → EF Core Config →
  Domain Aggregate → CQRS Command/Query + Handler → Minimal API Endpoint → Pinia store → Vue 3 page + route.
  Use when: adding a new resource/endpoint, implementing a new page, building a
  vertical slice end-to-end, new CRUD feature, new API resource.
argument-hint: "Describe the feature (e.g. 'add cashflow CRUD with category filter')"
---

# scaffold-feature — 全端功能鷹架（C# Clean Architecture）

這個 Skill 引導你從零建立一個完整的 Full-Stack 功能垂直切片。

## 何時使用

- 新增一個資源（asset, trade, goal, cashflow...）的完整 CRUD
- 需要同時動到 DB + API + 前端三層的功能
- 新增一個獨立頁面

## 步驟流程

### Step 1 — 確認需求
先回答這四個問題：
1. **資源名稱**是什麼？（單數 PascalCase，如 `Cashflow`；DB table 複數 snake_case `cashflows`）
2. **DB 是否需要新 table 或新欄位**？
3. **API 需要哪些端點**？（LIST / GET / POST / PUT / DELETE）
4. **前端頁面需要**：列表？表單？圖表？

### Step 2 — Domain Aggregate

建立 `src/PFM.Domain/Aggregates/{Resource}/`:
- `{Resource}.cs` — Aggregate Root（工廠方法、行為方法、業務規則）
- `{Resource}Id.cs` — Strongly-Typed ID（`record {Resource}Id(long Value)`）
- `Events/{Action}{Resource}DomainEvent.cs` — Domain Events

```csharp
// {Resource}.cs — 最小骨架
public sealed class {Resource} : AggregateRoot<{Resource}Id>
{
    private {Resource}() { }  // EF Core 用

    public static Result<{Resource}> Create({params})
    {
        // 業務規則驗證
        var entity = new {Resource} { ... };
        entity.RaiseDomainEvent(new {Resource}CreatedDomainEvent(entity.Id));
        return Result.Success(entity);
    }
}
```

### Step 3 — EF Core Migration

1. 新增 `src/PFM.Infrastructure/Persistence/Configurations/{Resource}Configuration.cs`
2. 若是新 Table，在 `PfmDbContext.cs` 加入 `DbSet`
3. 執行 Migration：
```bash
dotnet ef migrations add Add{Resource}Table \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API
dotnet ef database update \
    --project src/PFM.Infrastructure \
    --startup-project src/PFM.API
```

### Step 4 — Repository Interface

在 `src/PFM.Domain/Repositories/I{Resource}Repository.cs`:
```csharp
public interface I{Resource}Repository
{
    Task<{Resource}?> GetByIdAsync({Resource}Id id, CancellationToken ct = default);
    Task<IReadOnlyList<{Resource}>> GetAllAsync(CancellationToken ct = default);
    void Add({Resource} entity);
    void Remove({Resource} entity);
}
```

### Step 5 — CQRS Commands + Queries

建立 `src/PFM.Application/{Resource}/`:
```
Commands/
  Create{Resource}/
    Create{Resource}Command.cs      ← record 繼承 ICommand<{Resource}Dto>
    Create{Resource}CommandHandler.cs
    Create{Resource}CommandValidator.cs
Queries/
  Get{Resource}s/
    Get{Resource}sQuery.cs          ← record 繼承 IQuery<PagedResult<{Resource}Dto>>
    Get{Resource}sQueryHandler.cs
DTOs/
  {Resource}Dto.cs                  ← record，有靜態 From() 方法
```

### Step 6 — Repository 實作（Infrastructure）

`src/PFM.Infrastructure/Persistence/Repositories/{Resource}Repository.cs`:
- 繼承 `IRepository` 基底（若有）或直接實作
- 使用 `_context.{Resources}.Include(...).Where(...)` 查詢

### Step 7 — Minimal API Endpoint

在 `src/PFM.API/Endpoints/{Resource}Endpoints.cs`:
```csharp
public static void Map{Resource}s(this IEndpointRouteBuilder app)
{
    var g = app.MapGroup("/api/v1/{resources}").WithTags("{Resource}s");

    g.MapGet("/", async ([AsParameters] Get{Resource}sQuery qry, ISender sender, CancellationToken ct) =>
    {
        var result = await sender.Send(qry, ct);
        return result.IsSuccess
            ? Results.Ok(new { data = result.Value.Items, meta = result.Value.Meta })
            : result.Error.ToHttpResult();
    });

    g.MapPost("/", async (Create{Resource}Command cmd, ISender sender, CancellationToken ct) =>
    {
        var result = await sender.Send(cmd, ct);
        return result.IsSuccess
            ? Results.Created($"/api/v1/{resources}/{result.Value!.Id}", new { data = result.Value })
            : result.Error.ToHttpResult();
    });
}
```

### Step 8 — TypeScript 型別

在 `frontend/src/api/types.ts` 新增對應 interface：
```typescript
export interface {Resource} {
  id: number
  // NUMERIC → string（避免精度損失）
  price: string
  // 其他欄位...
  createdAt: string
}
```

### Step 9 — Pinia Store

在 `frontend/src/stores/{resource}.ts` 建立 Setup Store，必須包含：
- `loading` / `error` 狀態
- `fetchAll()` / `create()` / `update()` / `remove()` actions

### Step 10 — Vue 頁面 + 路由

在 `frontend/src/views/` 建立頁面，子元件放 `components/{resource}/`。
在 `frontend/src/router/index.ts` 新增 lazy-loaded 路由。

## 驗收條件

- [ ] `dotnet test` 全過
- [ ] `npm run type-check` 無錯誤
- [ ] API 端點回傳符合 `{"data": ..., "meta": ...}` 格式
- [ ] 前端有 loading / error / empty 三種狀態
- [ ] Domain 層零 NuGet 依賴
- [ ] Migration 可正常套用

