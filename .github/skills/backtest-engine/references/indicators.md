# Technical Indicators Reference

## SMA（Simple Moving Average）

```go
func CalcSMA(prices []float64, period int) []float64 {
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

## EMA（Exponential Moving Average）

```go
func CalcEMA(prices []float64, period int) []float64 {
    result := make([]float64, len(prices))
    for i := range result {
        result[i] = math.NaN()
    }
    if len(prices) < period {
        return result
    }
    k := 2.0 / float64(period+1)
    var sum float64
    for i := 0; i < period; i++ {
        sum += prices[i]
    }
    result[period-1] = sum / float64(period)
    for i := period; i < len(prices); i++ {
        result[i] = prices[i]*k + result[i-1]*(1-k)
    }
    return result
}
```

## RSI（Relative Strength Index）

```go
func CalcRSI(prices []float64, period int) []float64 {
    result := make([]float64, len(prices))
    for i := range result {
        result[i] = math.NaN()
    }
    if len(prices) < period+1 {
        return result
    }
    var gains, losses float64
    for i := 1; i <= period; i++ {
        diff := prices[i] - prices[i-1]
        if diff > 0 {
            gains += diff
        } else {
            losses -= diff
        }
    }
    avgGain := gains / float64(period)
    avgLoss := losses / float64(period)
    if avgLoss == 0 {
        result[period] = 100
    } else {
        rs := avgGain / avgLoss
        result[period] = 100 - 100/(1+rs)
    }
    for i := period + 1; i < len(prices); i++ {
        diff := prices[i] - prices[i-1]
        gain, loss := 0.0, 0.0
        if diff > 0 { gain = diff } else { loss = -diff }
        avgGain = (avgGain*float64(period-1) + gain) / float64(period)
        avgLoss = (avgLoss*float64(period-1) + loss) / float64(period)
        if avgLoss == 0 {
            result[i] = 100
        } else {
            result[i] = 100 - 100/(1+avgGain/avgLoss)
        }
    }
    return result
}
```

## Bollinger Bands

```go
func CalcBollingerBands(prices []float64, period int, mult float64) (upper, mid, lower []float64) {
    mid = CalcSMA(prices, period)
    upper = make([]float64, len(prices))
    lower = make([]float64, len(prices))
    for i := range prices {
        if math.IsNaN(mid[i]) {
            upper[i], lower[i] = math.NaN(), math.NaN()
            continue
        }
        var variance float64
        for j := i - period + 1; j <= i; j++ {
            d := prices[j] - mid[i]
            variance += d * d
        }
        std := math.Sqrt(variance / float64(period))
        upper[i] = mid[i] + mult*std
        lower[i] = mid[i] - mult*std
    }
    return
}
```

## Helper

```go
func extractAdjClose(candles []OHLCV) []float64 {
    prices := make([]float64, len(candles))
    for i, c := range candles {
        prices[i] = c.AdjClose
    }
    return prices
}
```
