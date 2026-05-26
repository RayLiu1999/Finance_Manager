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

# price-sync — 歷史價格資料同步

> 所有外部資料爬取後存進本地 `price_history` table。
> 回測引擎只查本地 DB，不依賴外部服務。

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

```go
func (s *SyncService) SyncSymbol(ctx context.Context, symbol, market string) error {
    // 1. 查 DB 最新日期（避免重複 fetch）
    lastDate, _ := s.repo.GetLastPriceDate(ctx, symbol, market)
    if lastDate.IsZero() {
        lastDate = time.Now().AddDate(-5, 0, 0) // 預設抓 5 年
    }

    // 2. 向 provider 抓資料
    candles, err := s.provider.GetHistory(ctx, symbol, market, lastDate, time.Now())

    // 3. 驗證資料
    valid := filterValid(candles)

    // 4. Upsert（ON CONFLICT DO UPDATE，冪等）
    for _, c := range valid {
        s.repo.UpsertPriceHistory(ctx, toParams(c))
    }
    return nil
}
```

## Rate Limiting

```go
import "golang.org/x/time/rate"

// TWSE：1 req / 1.2 秒
twseLimiter := rate.NewLimiter(rate.Every(1200*time.Millisecond), 1)

// FinMind 免費：建議 5 req / 分鐘
finmindLimiter := rate.NewLimiter(rate.Every(12*time.Second), 1)

// 使用時
if err := limiter.Wait(ctx); err != nil {
    return fmt.Errorf("rate limit: %w", err)
}
```

## 資料驗證規則

```go
func validateOHLCV(c OHLCV) error {
    if c.Date.After(time.Now()) {
        return fmt.Errorf("future date: %s", c.Date)
    }
    if c.Low > c.Open || c.Low > c.Close {
        return fmt.Errorf("low > open or close")
    }
    if c.High < c.Open || c.High < c.Close {
        return fmt.Errorf("high < open or close")
    }
    if c.AdjClose <= 0 {
        return fmt.Errorf("invalid adj_close: %.4f", c.AdjClose)
    }
    if c.Volume < 0 {
        return fmt.Errorf("negative volume")
    }
    return nil
}
```

## Upsert SQL

```sql
-- name: UpsertPriceHistory :exec
INSERT INTO price_history (
    symbol, market, date, open, high, low, close, volume, adj_close, source
) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
ON CONFLICT (symbol, market, date)
DO UPDATE SET
    open      = EXCLUDED.open,
    high      = EXCLUDED.high,
    low       = EXCLUDED.low,
    close     = EXCLUDED.close,
    volume    = EXCLUDED.volume,
    adj_close = EXCLUDED.adj_close,
    source    = EXCLUDED.source;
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
