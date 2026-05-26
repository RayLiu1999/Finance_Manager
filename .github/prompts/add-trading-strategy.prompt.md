---
mode: agent
description: >
  在回測引擎中新增一個交易策略（如 MA 交叉、RSI、布林通道）。
  使用時請描述：策略名稱、指標計算邏輯、進出場條件。
---

# 新增回測交易策略

請依據以下資訊，在回測引擎中實作新策略：

**策略名稱**：$PLACEHOLDER_STRATEGY_NAME
**策略描述**：$PLACEHOLDER_DESCRIPTION

---

## 策略架構（必須遵守）

```go
// backend/internal/domain/strategy/interface.go
type Strategy interface {
    // Name 回傳策略識別名稱
    Name() string
    
    // Params 回傳當前策略參數（用於報告顯示）
    Params() map[string]interface{}
    
    // GenerateSignals 根據 K 線資料產生交易訊號
    // candles 是按時間升序排列的歷史 K 線
    // 回傳 Signal slice，只包含有動作的日期
    GenerateSignals(candles []OHLCV) []Signal
}

type Signal struct {
    Date   time.Time
    Action SignalAction  // BUY or SELL
    Price  float64       // 訊號當日收盤價（用 adj_close）
    Reason string        // 說明（如 "MA5 crosses above MA20"）
}

type SignalAction string
const (
    SignalBuy  SignalAction = "BUY"
    SignalSell SignalAction = "SELL"
)
```

## 你需要依序完成以下步驟

### 1. 確認 strategy interface
閱讀 `backend/internal/domain/strategy/interface.go` 確認 interface 定義。

### 2. 建立策略檔案
`backend/internal/domain/strategy/{strategy_name}.go`

**注意**：
- 策略計算必須使用 `adj_close`（還原權值收盤價），不用 `close`
- 指標計算要處理 warm-up 期間（如 MA(20) 前 19 根 K 線沒有訊號）
- 策略參數必須可從外部設定（不要 hardcode 在邏輯裡）

### 3. 實作指標計算輔助函式
```go
// 計算 SMA（Simple Moving Average）
func calcSMA(prices []float64, period int) []float64 {
    if len(prices) < period {
        return nil
    }
    result := make([]float64, len(prices))
    for i := range result {
        result[i] = math.NaN()
    }
    var sum float64
    for i, p := range prices {
        sum += p
        if i >= period {
            sum -= prices[i-period]
        }
        if i >= period-1 {
            result[i] = sum / float64(period)
        }
    }
    return result
}
```

### 4. 撰寫 Table-Driven 單元測試
`backend/internal/domain/strategy/{strategy_name}_test.go`

測試需包含：
- 正常觸發 BUY 訊號
- 正常觸發 SELL 訊號
- K 線數量不足 warm-up 時無訊號
- 邊界條件（恰好等於門檻值）

### 5. 在回測引擎中注冊新策略
`backend/internal/domain/backtest.go` — 確認 strategy registry 或 factory 的位置並新增。

---

## 常見策略範例結構

### MA 交叉策略
```go
type MACrossStrategy struct {
    FastPeriod int  // 短均線週期，如 5
    SlowPeriod int  // 長均線週期，如 20
}

func (s *MACrossStrategy) GenerateSignals(candles []OHLCV) []Signal {
    prices := extractAdjClose(candles)
    fast := calcSMA(prices, s.FastPeriod)
    slow := calcSMA(prices, s.SlowPeriod)
    
    var signals []Signal
    for i := 1; i < len(candles); i++ {
        if math.IsNaN(fast[i]) || math.IsNaN(slow[i]) {
            continue
        }
        // 黃金交叉：fast 由下穿上
        if fast[i-1] < slow[i-1] && fast[i] > slow[i] {
            signals = append(signals, Signal{
                Date:   candles[i].Date,
                Action: SignalBuy,
                Price:  candles[i].AdjClose,
                Reason: fmt.Sprintf("MA%d crosses above MA%d", s.FastPeriod, s.SlowPeriod),
            })
        }
        // 死亡交叉：fast 由上穿下
        if fast[i-1] > slow[i-1] && fast[i] < slow[i] {
            signals = append(signals, Signal{
                Date:   candles[i].Date,
                Action: SignalSell,
                Price:  candles[i].AdjClose,
                Reason: fmt.Sprintf("MA%d crosses below MA%d", s.FastPeriod, s.SlowPeriod),
            })
        }
    }
    return signals
}
```
