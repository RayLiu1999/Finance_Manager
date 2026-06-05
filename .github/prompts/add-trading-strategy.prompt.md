---
mode: agent
description: >
  在回測引擎中新增一個交易策略（如 MA 交叉、RSI、布林通道）。
  使用時請描述：策略名稱、指標計算邏輯、進出場條件。
---

# 新增回測交易策略（C# IStrategy）

請依據以下資訊，在回測引擎中實作新策略：

**策略名稱**：$PLACEHOLDER_STRATEGY_NAME
**策略描述**：$PLACEHOLDER_DESCRIPTION

---

## 策略架構（必須遵守）

```csharp
// src/PFM.Application/Backtest/Strategies/IStrategy.cs
public interface IStrategy
{
    /// <summary>策略識別名稱</summary>
    string Name { get; }

    /// <summary>策略參數（用於報告顯示）</summary>
    IReadOnlyDictionary<string, object> Params { get; }

    /// <summary>
    /// 根據 K 線資料產生交易訊號。
    /// candles 是按時間升序排列的歷史 K 線。
    /// 只回傳有動作的日期。
    /// </summary>
    IReadOnlyList<Signal> GenerateSignals(IReadOnlyList<PriceBar> candles);
}

public record Signal(
    DateOnly Date,
    SignalAction Action,
    decimal Price,      // 使用 adj_close
    string Reason);

public enum SignalAction { Buy, Sell }
```

## 你需要依序完成以下步驟

### 1. 確認 IStrategy interface
閱讀 `src/PFM.Application/Backtest/Strategies/IStrategy.cs` 確認 interface 定義。

### 2. 建立策略檔案
`src/PFM.Application/Backtest/Strategies/{StrategyName}Strategy.cs`

**注意**：
- 策略計算必須使用 `AdjClose`（還原權值收盤價），不用 `Close`
- 指標計算要處理 warm-up 期間（如 MA(20) 前 19 根 K 線沒有訊號）
- 策略參數必須可從外部設定（不要 hardcode 在邏輯裡）

### 3. 實作指標計算輔助方法
```csharp
// 計算 SMA
private static decimal[] CalcSma(decimal[] prices, int period)
{
    var result = new decimal[prices.Length];
    Array.Fill(result, decimal.MinValue); // 表示 NaN
    decimal sum = 0;
    for (int i = 0; i < prices.Length; i++)
    {
        sum += prices[i];
        if (i >= period) sum -= prices[i - period];
        if (i >= period - 1)
            result[i] = sum / period;
    }
    return result;
}
```

### 4. 撰寫單元測試（xUnit）
`tests/PFM.Application.Tests/Backtest/Strategies/{StrategyName}StrategyTests.cs`

測試需包含：
- 正常觸發 BUY 訊號
- 正常觸發 SELL 訊號
- K 線數量不足 warm-up 時無訊號
- 邊界條件（恰好等於門檻值）

### 5. 在回測引擎中注冊新策略
確認 `src/PFM.Application/Backtest/BacktestEngine.cs` 的 strategy registry 或 DI 註冊。

---

## 常見策略範例結構

### MA 交叉策略
```csharp
public class MaCrossStrategy : IStrategy
{
    public string Name => "MACross";
    public int FastPeriod { get; }
    public int SlowPeriod { get; }

    public IReadOnlyDictionary<string, object> Params => new Dictionary<string, object>
    {
        ["FastPeriod"] = FastPeriod,
        ["SlowPeriod"] = SlowPeriod
    };

    public MaCrossStrategy(int fastPeriod = 5, int slowPeriod = 20)
    {
        FastPeriod = fastPeriod;
        SlowPeriod = slowPeriod;
    }

    public IReadOnlyList<Signal> GenerateSignals(IReadOnlyList<PriceBar> candles)
    {
        var prices = candles.Select(c => c.AdjClose).ToArray();
        var fast = CalcSma(prices, FastPeriod);
        var slow = CalcSma(prices, SlowPeriod);

        var signals = new List<Signal>();
        for (int i = 1; i < candles.Count; i++)
        {
            if (fast[i - 1] == decimal.MinValue || slow[i - 1] == decimal.MinValue) continue;

            // 黃金交叉：fast 由下穿上
            if (fast[i - 1] < slow[i - 1] && fast[i] > slow[i])
                signals.Add(new Signal(candles[i].Date, SignalAction.Buy, candles[i].AdjClose,
                    $"MA{FastPeriod} crosses above MA{SlowPeriod}"));

            // 死亡交叉：fast 由上穿下
            if (fast[i - 1] > slow[i - 1] && fast[i] < slow[i])
                signals.Add(new Signal(candles[i].Date, SignalAction.Sell, candles[i].AdjClose,
                    $"MA{FastPeriod} crosses below MA{SlowPeriod}"));
        }
        return signals;
    }
}
```
