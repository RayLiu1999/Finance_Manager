---
name: backtest-engine
description: >
  Design and implement the backtesting engine: strategy interface, signal generation,
  portfolio simulation, performance metrics (Sharpe ratio, max drawdown, CAGR).
  Use when: building backtest features (Phase 2), implementing trading strategies,
  calculating backtest performance report, adding MA cross / RSI / Bollinger strategies,
  running strategy simulations on historical price data.
argument-hint: "Describe the strategy or backtest task (e.g. 'implement RSI strategy')"
---

# backtest-engine — 回測引擎設計

> Phase 2 功能。回測引擎查詢本地 `price_history` table，不打外部 API。
> **adj_close 是唯一正確的回測基準**，使用 `close` 會因除權息導致結果失真。

## 架構設計

```
price_history (adj_close)
       ↓
Strategy.GenerateSignals([]OHLCV) → []Signal
       ↓
BacktestEngine.Run(signals, capital) → BacktestResult
       ↓
PerformanceReport (Sharpe, MaxDD, CAGR, Win Rate)
```

## Strategy Interface

```go
// backend/internal/domain/strategy/interface.go
type Strategy interface {
    Name() string
    Params() map[string]interface{}
    GenerateSignals(candles []OHLCV) []Signal
}

type Signal struct {
    Date   time.Time
    Action SignalAction  // "BUY" | "SELL"
    Price  float64       // 用 adj_close
    Reason string
}

type OHLCV struct {
    Date     time.Time
    Open, High, Low, Close float64
    AdjClose float64  // 回測必用這個
    Volume   int64
}
```

## 回測引擎核心

```go
// backend/internal/domain/backtest.go
type BacktestConfig struct {
    Symbol     string
    Market     string
    From, To   time.Time
    InitCapital float64
    Strategy   strategy.Strategy
    Commission  float64  // 0.001425
    Tax         float64  // 0.003 or 0.001 for ETF
}

type BacktestResult struct {
    Trades      []SimulatedTrade
    FinalValue  float64
    TotalReturn float64  // 百分比
    CAGR        float64
    SharpeRatio float64
    MaxDrawdown float64
    WinRate     float64
    TotalTrades int
    ProfitTrades int
}

type SimulatedTrade struct {
    EntryDate  time.Time
    EntryPrice float64
    ExitDate   time.Time
    ExitPrice  float64
    Qty        float64
    PnL        float64
    PnLPct     float64
}
```

## 績效指標計算

### CAGR（年化複合報酬率）
```go
func CalcCAGR(initialValue, finalValue float64, days int) float64 {
    years := float64(days) / 365.25
    if years <= 0 || initialValue <= 0 {
        return 0
    }
    return math.Pow(finalValue/initialValue, 1/years) - 1
}
```

### Max Drawdown（最大回撤）
```go
func CalcMaxDrawdown(equityCurve []float64) float64 {
    maxDD := 0.0
    peak := equityCurve[0]
    for _, v := range equityCurve {
        if v > peak {
            peak = v
        }
        dd := (peak - v) / peak
        if dd > maxDD {
            maxDD = dd
        }
    }
    return maxDD
}
```

### Sharpe Ratio（年化）
```go
func CalcSharpe(dailyReturns []float64, riskFreeRate float64) float64 {
    if len(dailyReturns) < 2 {
        return 0
    }
    mean := stat.Mean(dailyReturns, nil)
    std := stat.StdDev(dailyReturns, nil)
    if std == 0 {
        return 0
    }
    // 年化：sqrt(252) for 日報酬
    return (mean - riskFreeRate/252) / std * math.Sqrt(252)
}
```

## 內建策略實作

### 指標計算輔助
```go
func CalcSMA(prices []float64, period int) []float64 { ... }
func CalcEMA(prices []float64, period int) []float64 { ... }
func CalcRSI(prices []float64, period int) []float64 { ... }
func CalcBollingerBands(prices []float64, period int, stdMult float64) (upper, mid, lower []float64) { ... }
```

詳細指標公式參見 [Technical Indicators Reference](./references/indicators.md)。

### MA 交叉策略
```go
type MACrossStrategy struct {
    FastPeriod int  // 預設 5
    SlowPeriod int  // 預設 20
}
// 黃金交叉 → BUY，死亡交叉 → SELL
```

### RSI 策略
```go
type RSIStrategy struct {
    Period     int     // 預設 14
    Oversold   float64 // 預設 30，觸發 BUY
    Overbought float64 // 預設 70，觸發 SELL
}
```

## 回測 API 端點

```
POST /api/v1/backtest/run
Request:
{
  "symbol": "2330",
  "market": "TW",
  "from": "2020-01-01",
  "to": "2024-12-31",
  "strategy": "ma_cross",
  "params": { "fast_period": 5, "slow_period": 20 },
  "init_capital": 1000000
}
Response:
{
  "data": {
    "total_return": 0.342,
    "cagr": 0.078,
    "sharpe_ratio": 1.23,
    "max_drawdown": 0.187,
    "win_rate": 0.556,
    "equity_curve": [...],
    "trades": [...]
  }
}
```

## 前端回測頁面

回測頁面需要的 ECharts 圖表：
1. **報酬曲線**（折線圖）：策略資產 vs Buy & Hold 比較
2. **K 線圖 + 進出場標記**（candlestick + scatter）
3. **績效指標卡片**：CAGR, Sharpe, MaxDD, Win Rate

## 注意事項

1. **Warm-up 期間**：MA(20) 策略前 19 根無訊號，不得產生交易
2. **滑點**：回測預設忽略滑點，進出場用訊號當日收盤 adj_close
3. **不能同時持有多倉**：預設全倉操作，BUY 後未 SELL 不再買入
4. **不能空手賣出**：SELL 訊號前若無持倉則跳過

## 參考資源

- [Technical Indicators Reference](./references/indicators.md)
- [Performance Metrics Reference](./references/performance-metrics.md)
