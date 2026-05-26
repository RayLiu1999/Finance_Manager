---
name: pnl-calculation
description: >
  Domain knowledge for P&L (Profit & Loss) calculations: weighted average cost (AVG),
  realized PnL, unrealized PnL, time-weighted return (TWR), Taiwan stock fees and tax.
  Use when: implementing PnL logic, debugging portfolio numbers, calculating avg cost,
  computing realized/unrealized gains, TWR report, cost basis reconstruction.
argument-hint: "Describe what you need to calculate (e.g. 'rebuild portfolio avg cost from trades')"
---

# pnl-calculation — 損益計算領域知識

## 核心概念

### Source of Truth

```
trades table          ← 唯一真相，永不刪除
    ↓ 計算
portfolios table      ← 彙整快照，可隨時從 trades 重建
```

### 加權平均成本法（AVG）— 預設

**買入時更新均成本：**
```
新均成本 = (原持股 × 原均成本 + 買入股數 × 買入價) / (原持股 + 買入股數)
```

**賣出時計算已實現損益：**
```
已實現損益 = (賣出價 - 均成本) × 賣出股數 - 手續費 - 交易稅
```

Go 實作：
```go
func UpdateAvgCost(currentQty, currentAvg, buyQty, buyPrice float64) float64 {
    if currentQty+buyQty == 0 {
        return 0
    }
    return (currentQty*currentAvg + buyQty*buyPrice) / (currentQty + buyQty)
}

func CalcRealizedPnL(sellPrice, avgCost, qty, fee, tax float64) float64 {
    return (sellPrice-avgCost)*qty - fee - tax
}
```

## 台灣市場費用計算

```go
const (
    TWFeeBuyRate  = 0.001425 // 0.1425%，買入手續費
    TWFeeSellRate = 0.001425 // 0.1425%，賣出手續費
    TWTaxSellRate = 0.003    // 0.3%，一般股票賣出稅
    TWTaxETFRate  = 0.001    // 0.1%，ETF 賣出稅
)

func CalcTaiwanFee(price, qty float64) float64 {
    // 四捨五入到整數，最低 1 元
    fee := price * qty * TWFeeBuyRate
    if fee < 1 {
        return 1
    }
    return math.Round(fee)
}

func CalcTaiwanTax(price, qty float64, symbolType string) float64 {
    rate := TWTaxSellRate
    if symbolType == "etf" {
        rate = TWTaxETFRate
    }
    return math.Floor(price * qty * rate) // 無條件捨去
}
```

## 未實現損益

```go
func CalcUnrealizedPnL(currentPrice, avgCost, qty float64) float64 {
    return (currentPrice - avgCost) * qty
}

func CalcUnrealizedPnLPct(currentPrice, avgCost float64) float64 {
    if avgCost == 0 {
        return 0
    }
    return (currentPrice - avgCost) / avgCost * 100
}
```

## 時間加權報酬率（TWR）

排除現金流入流出的影響，衡量真實投資績效：

```
子期間報酬 rₙ = (期末價值) / (期初價值 + 本期現金流入) - 1
TWR = (1+r₁) × (1+r₂) × ... × (1+rₙ) - 1
```

```go
func CalcTWR(subPeriodReturns []float64) float64 {
    result := 1.0
    for _, r := range subPeriodReturns {
        result *= (1 + r)
    }
    return result - 1
}
```

> Phase 1 可先用簡單報酬率：`(現值 - 總成本) / 總成本`，TWR 在 Phase 2 加入。

## 從 Trades 重建 Portfolio（核心演算法）

```go
func RebuildPortfolio(trades []Trade) Portfolio {
    var qty, avgCost, totalCost, realizedPnL float64

    for _, t := range trades { // 必須按 trade_date ASC, id ASC 排序
        switch t.TradeType {
        case "BUY":
            avgCost = UpdateAvgCost(qty, avgCost, t.Quantity, t.Price)
            qty += t.Quantity
            totalCost += t.TotalAmount

        case "SELL":
            pnl := CalcRealizedPnL(t.Price, avgCost, t.Quantity, t.Fee, t.Tax)
            realizedPnL += pnl
            qty -= t.Quantity
            totalCost -= avgCost * t.Quantity // 按均成本減少持倉成本

            if qty <= 0 {
                qty = 0
                avgCost = 0  // 清空持倉時重置均成本
                totalCost = 0
            }
        }
    }

    return Portfolio{
        Quantity:    qty,
        AvgCost:     avgCost,
        TotalCost:   totalCost,
        RealizedPnL: realizedPnL,
    }
}
```

## 常見錯誤

1. **精度問題**：DB 用 `NUMERIC`，Go 中計算用 `float64`，前端顯示時從 string 轉換
2. **賣出超過持有量**：CalcRealizedPnL 前必須驗證 `qty <= currentHolding`
3. **均成本歸零時機**：持倉數量降為 0 時，avgCost 必須歸零，否則下次買入計算錯誤
4. **ETF vs 一般股票稅率**：賣出稅率不同，需要 `symbol_type` 欄位區分
5. **排序順序**：重建 portfolio 時，trades 必須按 `(trade_date ASC, id ASC)` 排序

## 相關參考

- [Taiwan Stock Fee Reference](./references/taiwan-fees.md)
- [TWR Calculation Reference](./references/twr-formula.md)
