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

C# 實作：
```csharp
public static decimal UpdateAvgCost(decimal currentQty, decimal currentAvg, decimal buyQty, decimal buyPrice)
{
    if (currentQty + buyQty == 0) return 0;
    return (currentQty * currentAvg + buyQty * buyPrice) / (currentQty + buyQty);
}

public static decimal CalcRealizedPnL(decimal sellPrice, decimal avgCost, decimal qty, decimal fee, decimal tax)
    => (sellPrice - avgCost) * qty - fee - tax;
```

## 台灣市場費用計算

```csharp
private const decimal TWFeeBuyRate  = 0.001425m; // 0.1425%，買入手續費
private const decimal TWFeeSellRate = 0.001425m; // 0.1425%，賣出手續費
private const decimal TWTaxSellRate = 0.003m;    // 0.3%，一般股票賣出稅
private const decimal TWTaxETFRate  = 0.001m;    // 0.1%，ETF 賣出稅

public static decimal CalcTaiwanFee(decimal price, decimal qty)
{
    // 四捨五入到整數，最低 1 元
    var fee = price * qty * TWFeeBuyRate;
    return Math.Max(1, Math.Round(fee, MidpointRounding.AwayFromZero));
}

public static decimal CalcTaiwanTax(decimal price, decimal qty, string symbolType)
{
    var rate = symbolType == "etf" ? TWTaxETFRate : TWTaxSellRate;
    return Math.Floor(price * qty * rate); // 無條件捨去
}
```

## 未實現損益

```csharp
public static decimal CalcUnrealizedPnL(decimal currentPrice, decimal avgCost, decimal qty)
    => (currentPrice - avgCost) * qty;

public static decimal CalcUnrealizedPnLPct(decimal currentPrice, decimal avgCost)
    => avgCost == 0 ? 0 : (currentPrice - avgCost) / avgCost * 100;
```

## 時間加權報酬率（TWR）

排除現金流入流出的影響，衡量真實投資績效：

```
子期間報酬 rₙ = (期末價值) / (期初價值 + 本期現金流入) - 1
TWR = (1+r₁) × (1+r₂) × ... × (1+rₙ) - 1
```

```csharp
public static decimal CalcTWR(IEnumerable<decimal> subPeriodReturns)
    => subPeriodReturns.Aggregate(1m, (acc, r) => acc * (1 + r)) - 1;
```

> Phase 1 可先用簡單報酬率：`(現值 - 總成本) / 總成本`，TWR 在 Phase 2 加入。

## 從 Trades 重建 Portfolio（核心演算法）

```csharp
public static PortfolioSnapshot RebuildPortfolio(IEnumerable<Trade> trades)
{
    decimal qty = 0, avgCost = 0, totalCost = 0, realizedPnL = 0;

    // 必須按 trade_date ASC, id ASC 排序
    foreach (var t in trades.OrderBy(t => t.TradeDate).ThenBy(t => t.Id))
    {
        if (t.TradeType == TradeType.Buy)
        {
            avgCost   = UpdateAvgCost(qty, avgCost, t.Quantity, t.Price);
            qty       += t.Quantity;
            totalCost += t.TotalAmount;
        }
        else if (t.TradeType == TradeType.Sell)
        {
            realizedPnL += CalcRealizedPnL(t.Price, avgCost, t.Quantity, t.Fee, t.Tax);
            qty       -= t.Quantity;
            totalCost -= avgCost * t.Quantity; // 按均成本減少持倉成本

            if (qty <= 0)
            {
                qty = 0; avgCost = 0; totalCost = 0; // 清空持倉時重置
            }
        }
    }

    return new PortfolioSnapshot(qty, avgCost, totalCost, realizedPnL);
}
```

## 常見錯誤

1. **精度問題**：DB 用 `NUMERIC`，C# 計算全程用 `decimal`（不用 `double`/`float`），前端顯示時從 string 轉換
2. **賣出超過持有量**：CalcRealizedPnL 前必須驗證 `qty <= currentHolding`
3. **均成本歸零時機**：持倉數量降為 0 時，avgCost 必須歸零，否則下次買入計算錯誤
4. **ETF vs 一般股票稅率**：賣出稅率不同，需要 `symbol_type` 欄位區分
5. **排序順序**：重建 portfolio 時，trades 必須按 `(trade_date ASC, id ASC)` 排序

## 相關參考

- [Taiwan Stock Fee Reference](./references/taiwan-fees.md)
- [TWR Calculation Reference](./references/twr-formula.md)
