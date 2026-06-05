---
name: price-sync
description: >
  Fetch, validate, and store historical price data from external sources into
  price_history table. Implements PriceProvider interface for TWSE, FinMind, Polygon.
  Use when: syncing historical K-line data, implementing new data provider,
  fetching stock price history, setting up data pipeline, adding price crawling,
  rate limiting external APIs, bulk upsert price_history.
argument-hint: "Describe the sync task (e.g. 'sync TWSE history for 2330 from 2020 to now')"
---

# price-sync — 歷史價格資料同步（C# + Polly）

> 所有外部資料爬取後存進本地 `price_history` table。
> 回測引擎只查本地 DB，不依賴外部服務。

## Provider 架構

```
IPriceProvider interface
    ├── TwseProvider    (台股歷史，免費，無需 token)
    ├── FinMindProvider (台股還原除權息，需 API key)
    ├── FugleProvider   (即時報價，Phase 3)
    └── PolygonProvider (美股，Phase 3)
```

## 關鍵 Interface（Application 層 Port）

```csharp
// src/PFM.Application/Abstractions/IPriceProvider.cs
public interface IPriceProvider
{
    Task<IReadOnlyList<PriceBar>> GetHistoryAsync(
        string symbol, string market,
        DateOnly from, DateOnly to,
        CancellationToken ct = default);
}

public record PriceBar(
    DateOnly Date,
    decimal Open, decimal High, decimal Low, decimal Close,
    decimal AdjClose,  // 必填，回測基準
    long Volume,
    string Source);
```

## 資料來源對照

| 來源 | Market | 特點 | AdjClose 來源 |
|------|--------|------|--------------|
| TWSE | TW | 完全免費，格式舊 | FinMind `TaiwanStockPriceAdj` |
| FinMind | TW | 付費有完整還原價 | dataset: `TaiwanStockPriceAdj` |
| Polygon.io | US | 免費延遲 15 分鐘 | 欄位直接提供 `adjClose` |

## TWSE API 格式

```
GET https://www.twse.com.tw/exchangeReport/STOCK_DAY
    ?response=json&date=20240101&stockNo=2330
```

Response 解析：
- 日期：民國年格式 `113/01/02` → 西元 `2024/01/02`
- 價格：含逗號 `1,234.56` → 需 `s.Replace(",", "")`
- 欄位順序：`[日期, 成交股數, 成交金額, 開盤, 最高, 最低, 收盤, 漲跌, 成交筆數]`

## HttpClient + Polly 設定

```csharp
// src/PFM.API/Program.cs
builder.Services.AddHttpClient<TwseProvider>(client =>
{
    client.BaseAddress = new Uri("https://www.twse.com.tw");
    client.Timeout = TimeSpan.FromSeconds(30);
})
.AddPolicyHandler(GetRetryPolicy())
.AddPolicyHandler(GetCircuitBreakerPolicy());

// 指數退避重試（3 次）
static IAsyncPolicy<HttpResponseMessage> GetRetryPolicy() =>
    HttpPolicyExtensions.HandleTransientHttpError()
        .WaitAndRetryAsync(3,
            retryAttempt => TimeSpan.FromSeconds(Math.Pow(2, retryAttempt)));

// 熔斷器
static IAsyncPolicy<HttpResponseMessage> GetCircuitBreakerPolicy() =>
    HttpPolicyExtensions.HandleTransientHttpError()
        .CircuitBreakerAsync(5, TimeSpan.FromSeconds(30));
```

## 增量同步流程

```csharp
// src/PFM.Infrastructure/Providers/PriceSyncService.cs
public async Task SyncSymbolAsync(string symbol, string market, CancellationToken ct)
{
    // 1. 查 DB 最新日期（避免重複 fetch）
    var lastDate = await _db.PriceHistories
        .Where(p => p.Symbol == symbol && p.Market == market)
        .MaxAsync(p => (DateOnly?)p.Date, ct)
        ?? DateOnly.FromDateTime(DateTime.Now.AddYears(-5));

    // 2. 向 provider 抓資料（Polly 自動重試）
    var bars = await _provider.GetHistoryAsync(symbol, market, lastDate, DateOnly.FromDateTime(DateTime.Now), ct);

    // 3. 驗證資料
    var valid = bars.Where(Validate).ToList();

    // 4. Bulk Upsert（EFCore.BulkExtensions 或原生 SQL）
    await _db.PriceHistories
        .UpsertRange(valid.Select(b => new PriceHistory { ... }))
        .On(p => new { p.Symbol, p.Market, p.Date })
        .NoUpdate()
        .RunAsync(ct);
}
```

## Rate Limiting（C#）

```csharp
// 使用 SemaphoreSlim 或 Polly RateLimiter
private readonly SemaphoreSlim _rateLimiter = new(1, 1);

private async Task<T> WithRateLimitAsync<T>(Func<Task<T>> action, TimeSpan minInterval)
{
    await _rateLimiter.WaitAsync();
    try
    {
        var sw = Stopwatch.StartNew();
        var result = await action();
        var remaining = minInterval - sw.Elapsed;
        if (remaining > TimeSpan.Zero)
            await Task.Delay(remaining);
        return result;
    }
    finally { _rateLimiter.Release(); }
}
// TWSE：1 req / 1.2 秒 → minInterval = TimeSpan.FromSeconds(1.2)
```

## 資料驗證規則

```csharp
private static bool Validate(PriceBar b) =>
    b.Date <= DateOnly.FromDateTime(DateTime.Now) &&
    b.Low <= b.Open && b.Low <= b.Close &&
    b.High >= b.Open && b.High >= b.Close &&
    b.AdjClose > 0 &&
    b.Volume >= 0;
```

## 同步 API 端點

```
POST /api/v1/prices/sync
Body: { "symbol": "2330", "market": "TW", "from": "2020-01-01" }

GET /api/v1/prices/{symbol}?market=TW&from=2024-01-01&to=2024-12-31
Response: { "data": [{ "date": "2024-01-02", "adjClose": 580.0, ... }] }
```

## 環境變數

```bash
FINMIND__ApiKey=xxx    # FinMind API key
FUGLE__ApiKey=xxx      # Fugle API key（Phase 3）
POLYGON__ApiKey=xxx    # Polygon.io API key（Phase 3）
```

> 所有 API key 一律從 `IConfiguration`（`appsettings.json` 或 `Secret Manager`）讀取，**禁止 hardcode**。

## Provider 架構

```
PriceProvider interface
    ├── TWSeProvider    (台股歷史，免費，無需 token)
    ├── FinMindProvider (台股還原除權息，需 token)
    ├── FugleProvider   (即時報價，Phase 3)
    └── PolygonProvider (美股，Phase 3)
```

## 關鍵 Interface

```go
type PriceProvider interface {
    GetHistory(ctx context.Context, symbol, market string, from, to time.Time) ([]OHLCV, error)
}

type OHLCV struct {
    Date     time.Time
    Open, High, Low, Close float64
    AdjClose float64  // 必填，回測基準
    Volume   int64
    Source   string   // "twse" | "finmind" | "polygon"
}
```

## 資料來源對照

| 來源 | Market | 特點 | adj_close 來源 |
|------|--------|------|---------------|
| TWSE | TW | 完全免費，格式舊 | FinMind TaiwanStockPriceAdj |
| FinMind | TW | 付費有完整還原價 | dataset: TaiwanStockPriceAdj |
| Polygon.io | US | 免費延遲 15 分鐘 | 欄位直接提供 adjClose |

## TWSE API 格式

```
GET https://www.twse.com.tw/exchangeReport/STOCK_DAY
    ?response=json&date=20240101&stockNo=2330
```

Response 解析：
- 日期：民國年格式 `113/01/02` → 西元 `2024/01/02`
- 價格：含逗號 `1,234.56` → 需 `strings.ReplaceAll(",", "")`
- 欄位順序：`[日期, 成交股數, 成交金額, 開盤, 最高, 最低, 收盤, 漲跌, 成交筆數]`

詳細解析邏輯見 [TWSE Parser Reference](./references/twse-parser.md)。

## 增量同步流程

```csharp
public async Task SyncSymbolAsync(string symbol, string market, CancellationToken ct)
{
    // 1. 查 DB 最新日期（避免重複 fetch）
    var lastDate = await _context.PriceHistories
        .Where(p => p.Symbol == symbol && p.Market == market)
        .MaxAsync(p => (DateOnly?)p.Date, ct)
        ?? DateOnly.FromDateTime(DateTime.Today.AddYears(-5));

    // 2. 向 provider 抓資料
    var bars = await _provider.GetHistoryAsync(symbol, market, lastDate, DateOnly.FromDateTime(DateTime.Today), ct);

    // 3. 驗證並批次 Upsert（冪等）
    foreach (var bar in bars.Where(ValidatePriceBar))
        await UpsertPriceBarAsync(bar, ct);
}
```

## Rate Limiting

```csharp
// SemaphoreSlim 控制並發（TWSE：1 req / 1.2 秒）
private readonly SemaphoreSlim _throttle = new(1, 1);

private async Task ThrottledAsync(Func<Task> call, TimeSpan delay, CancellationToken ct)
{
    await _throttle.WaitAsync(ct);
    try
    {
        await call();
        await Task.Delay(delay, ct);
    }
    finally { _throttle.Release(); }
}

// TWSE
await ThrottledAsync(() => FetchTwse(...), TimeSpan.FromMilliseconds(1200), ct);

// FinMind 免費：建議 5 req / 分鐘
await ThrottledAsync(() => FetchFinMind(...), TimeSpan.FromSeconds(12), ct);
```

## 資料驗證規則

```csharp
private static bool ValidatePriceBar(PriceBar b) =>
    b.Date <= DateOnly.FromDateTime(DateTime.Today) &&
    b.Low  <= b.Open  && b.Low  <= b.Close &&
    b.High >= b.Open  && b.High >= b.Close &&
    b.Volume >= 0 &&
    b.AdjClose > 0;
```

## Upsert（EF Core ExecuteUpdateAsync）

```csharp
// 批次 Upsert price_history（EF Core 10 ExecuteSqlRaw）
await _context.Database.ExecuteSqlRawAsync("""
    INSERT INTO price_history (symbol, market, date, open, high, low, close, volume, adj_close, source)
    VALUES ({0},{1},{2},{3},{4},{5},{6},{7},{8},{9})
    ON CONFLICT (symbol, market, date)
    DO UPDATE SET
        open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low,
        close = EXCLUDED.close, volume = EXCLUDED.volume,
        adj_close = EXCLUDED.adj_close, source = EXCLUDED.source
    """,
    bar.Symbol, bar.Market, bar.Date, bar.Open, bar.High, bar.Low,
    bar.Close, bar.Volume, bar.AdjClose, bar.Source);
```

## 同步 API 端點

```
POST /api/v1/prices/sync
Body: { "symbol": "2330", "market": "TW", "from": "2020-01-01" }

GET /api/v1/prices/{symbol}?market=TW&from=2024-01-01&to=2024-12-31
Response: { "data": [{ "date": "2024-01-02", "adjClose": 580.0, ... }] }
```

## 環境變數

```bash
FINMIND_TOKEN=xxx    # FinMind API token
FUGLE_API_KEY=xxx    # Fugle API key（Phase 3）
POLYGON_API_KEY=xxx  # Polygon.io API key（Phase 3）
```

> 所有 API key 一律從環境變數讀取，**禁止 hardcode**。

## 參考資源

- [TWSE Parser Reference](./references/twse-parser.md)
- [FinMind API Reference](./references/finmind-api.md)
