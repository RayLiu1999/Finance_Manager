---
name: efcore-repository
description: >
  EF Core Repository pattern: IRepository<T>/IUnitOfWork interfaces, EfCoreRepository<T>
  implementation, Scrutor Decorator pattern for transparent caching, Domain Events
  dispatch in overridden SaveChangesAsync via ChangeTracker.
  Use when: implementing a new Repository, adding Scrutor Decorator for caching,
  wiring Domain Events dispatch, configuring Unit of Work, setting up DbContext.
argument-hint: "Describe the repository task (e.g. 'add Trade repository with Scrutor caching decorator')"
---

# efcore-repository — EF Core Repository + Scrutor Decorator

> Repository 是 Domain 與 Infrastructure 之間的抽象層。
> Domain 層只看 interface，不知道 EF Core 的存在。

## 目錄結構

```
src/PFM.Infrastructure/Persistence/
  PfmDbContext.cs
  UnitOfWork.cs
  Configurations/
    TradeConfiguration.cs
    PortfolioConfiguration.cs
  Repositories/
    EfCoreTradeRepository.cs        ← 基本實作
    CachedTradeRepository.cs        ← Scrutor Decorator（可選）
```

## IRepository Interfaces（Domain 層）

```csharp
// src/PFM.Domain/Repositories/ITradeRepository.cs
public interface ITradeRepository
{
    Task<Trade?> GetByIdAsync(TradeId id, CancellationToken ct = default);
    Task<IReadOnlyList<Trade>> GetBySymbolAsync(string symbol, string market, CancellationToken ct = default);
    void Add(Trade trade);
    void Remove(Trade trade);
}

// src/PFM.Domain/Repositories/IUnitOfWork.cs
public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken ct = default);
    Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct = default);
}
```

## EF Core Repository 實作

```csharp
// src/PFM.Infrastructure/Persistence/Repositories/EfCoreTradeRepository.cs
public class EfCoreTradeRepository : ITradeRepository
{
    protected readonly PfmDbContext Context;

    public EfCoreTradeRepository(PfmDbContext context)
        => Context = context;

    public async Task<Trade?> GetByIdAsync(TradeId id, CancellationToken ct = default)
        => await Context.Trades
            .FirstOrDefaultAsync(t => t.Id == id, ct);

    public async Task<IReadOnlyList<Trade>> GetBySymbolAsync(
        string symbol, string market, CancellationToken ct = default)
        => await Context.Trades
            .Where(t => t.Symbol.Value == symbol && t.Market == market)
            .OrderByDescending(t => t.TradeDate)
            .AsNoTracking()
            .ToListAsync(ct);

    public void Add(Trade trade)
        => Context.Trades.Add(trade);

    public void Remove(Trade trade)
        => Context.Trades.Remove(trade);
}
```

## UnitOfWork（含 Domain Events 派發）

```csharp
// src/PFM.Infrastructure/Persistence/UnitOfWork.cs
public class UnitOfWork : IUnitOfWork
{
    private readonly PfmDbContext _context;
    private readonly IPublisher _publisher;  // MediatR IPublisher

    public UnitOfWork(PfmDbContext context, IPublisher publisher)
    {
        _context = context;
        _publisher = publisher;
    }

    public async Task<int> SaveChangesAsync(CancellationToken ct = default)
    {
        // 1. 先 SaveChanges（讓 EF Core 生成 BIGSERIAL PK）
        var result = await _context.SaveChangesAsync(ct);

        // 2. 收集並派發 Domain Events（SaveChanges 後，PK 已確定）
        await DispatchDomainEventsAsync(ct);

        return result;
    }

    public Task<IDbContextTransaction> BeginTransactionAsync(CancellationToken ct = default)
        => _context.Database.BeginTransactionAsync(ct);

    private async Task DispatchDomainEventsAsync(CancellationToken ct)
    {
        // 從 ChangeTracker 收集所有 Aggregate 的 Domain Events
        var aggregates = _context.ChangeTracker
            .Entries<AggregateRoot<long>>()  // 可替換為你的基底型別
            .Where(e => e.Entity.DomainEvents.Any())
            .Select(e => e.Entity)
            .ToList();

        var events = aggregates
            .SelectMany(a => a.PopDomainEvents())
            .ToList();

        foreach (var @event in events)
        {
            await _publisher.Publish(@event, ct);
        }
    }
}
```

> `Domain Events` 的派發發生在 `SaveChangesAsync` **之後**，確保 DB 已寫入、PK 已生成。

## PfmDbContext

```csharp
// src/PFM.Infrastructure/Persistence/PfmDbContext.cs
public class PfmDbContext : DbContext
{
    public PfmDbContext(DbContextOptions<PfmDbContext> options) : base(options) { }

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

## Scrutor Decorator（透明快取）

Scrutor 讓你在**不修改 EfCoreTradeRepository** 的情況下，
透過裝飾器模式加上快取功能。

```csharp
// src/PFM.Infrastructure/Persistence/Repositories/CachedTradeRepository.cs
public class CachedTradeRepository : ITradeRepository
{
    private readonly ITradeRepository _inner;  // 被裝飾的原始實作
    private readonly IMemoryCache _cache;
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(5);

    public CachedTradeRepository(ITradeRepository inner, IMemoryCache cache)
    {
        _inner = inner;
        _cache = cache;
    }

    public async Task<Trade?> GetByIdAsync(TradeId id, CancellationToken ct = default)
    {
        var key = $"trade:{id.Value}";
        return await _cache.GetOrCreateAsync(key, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = CacheDuration;
            return await _inner.GetByIdAsync(id, ct);
        });
    }

    public async Task<IReadOnlyList<Trade>> GetBySymbolAsync(
        string symbol, string market, CancellationToken ct = default)
        // List 查詢通常不快取（資料變化快），直接透傳
        => await _inner.GetBySymbolAsync(symbol, market, ct);

    public void Add(Trade trade)
        => _inner.Add(trade);  // 透傳，快取失效由 Application 或 Domain Event Handler 處理

    public void Remove(Trade trade)
        => _inner.Remove(trade);
}
```

### DI 注冊（Scrutor）

```csharp
// src/PFM.API/Program.cs
builder.Services.AddMemoryCache();

// 1. 先注冊原始實作
builder.Services.AddScoped<ITradeRepository, EfCoreTradeRepository>();

// 2. 用 Scrutor Decorate 包裝（只需這一行！）
builder.Services.Decorate<ITradeRepository, CachedTradeRepository>();

// 3. UnitOfWork
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

// 4. DbContext
builder.Services.AddDbContext<PfmDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default"))
           .UseSnakeCaseNamingConvention());
```

> Scrutor 的 `Decorate<TService, TDecorator>()` 自動：
> - 把 `CachedTradeRepository` 注冊為 `ITradeRepository`
> - 把原本的 `EfCoreTradeRepository` 注入到 `CachedTradeRepository._inner`

## Domain Event Handler 範例

```csharp
// src/PFM.Application/Trades/Events/TradePlacedDomainEventHandler.cs
public class TradePlacedDomainEventHandler
    : INotificationHandler<TradePlacedDomainEvent>
{
    private readonly IPortfolioRepository _portfolioRepo;
    private readonly IUnitOfWork _uow;
    private readonly ILogger<TradePlacedDomainEventHandler> _logger;

    public async Task Handle(TradePlacedDomainEvent notification, CancellationToken ct)
    {
        _logger.LogInformation(
            "Trade placed: {Symbol} {TradeType} {Quantity}@{Price}",
            notification.Symbol, notification.TradeType,
            notification.Quantity, notification.Price);

        // 更新 Portfolio 快照（portfolio 是由 trades 計算的彙整）
        await UpdatePortfolioAsync(notification, ct);
    }
}
```

## 常見問題

### Q: Handler 應該用 Repository 還是直接 DbContext？
- **Command Handler** → 用 `ITradeRepository`（透過 DI，支援 Decorator）
- **Query Handler** → 可直接用 `PfmDbContext`（`AsNoTracking()`，效能較好，不需要 Decorator）

### Q: 什麼時候加 Scrutor Decorator？
- 只快取**單筆讀取**（`GetById`），列表查詢通常不快取
- 只在 **Query 熱路徑** 上加，不要過早優化
- Domain Events 可觸發快取失效（`_cache.Remove(key)`）

### Q: Domain Events 在 SaveChanges 前還是後派發？
- **SaveChanges 之後**（本專案的設計）
- 原因：Entity 的 ID（BIGSERIAL）在 SaveChanges 後才確定，Domain Event 需要帶 ID
