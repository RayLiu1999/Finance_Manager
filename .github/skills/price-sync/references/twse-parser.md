# TWSE Parser Reference

## API Endpoint

```
GET https://www.twse.com.tw/exchangeReport/STOCK_DAY
    ?response=json
    &date=20240101      ← 當月第一天，YYYYMMDD 格式
    &stockNo=2330
```

每次只能抓一個月的資料，需要迴圈逐月抓取。

## Response 結構

```json
{
  "stat": "OK",
  "title": "113年01月 2330 台積電           各日成交資訊",
  "fields": ["日期","成交股數","成交金額","開盤價","最高價","最低價","收盤價","漲跌價差","成交筆數"],
  "data": [
    ["113/01/02","29,778,904","...", "593.00","600.00","590.00","600.00","+9.00","41,815"],
    ...
  ]
}
```

## 解析邏輯

```go
func parseTWSEDate(dateStr string) (time.Time, error) {
    // 民國年 113/01/02 → 西元 2024/01/02
    parts := strings.Split(dateStr, "/")
    if len(parts) != 3 {
        return time.Time{}, fmt.Errorf("invalid date format: %s", dateStr)
    }
    year, err := strconv.Atoi(parts[0])
    if err != nil {
        return time.Time{}, fmt.Errorf("invalid year: %w", err)
    }
    return time.Parse("2006/01/02",
        fmt.Sprintf("%d/%s/%s", year+1911, parts[1], parts[2]))
}

func cleanPrice(s string) float64 {
    s = strings.TrimSpace(s)
    s = strings.ReplaceAll(s, ",", "")
    if s == "--" || s == "" {
        return 0
    }
    f, _ := strconv.ParseFloat(s, 64)
    return f
}

func parseTWSERow(row []string) (OHLCV, error) {
    date, err := parseTWSEDate(row[0])
    if err != nil {
        return OHLCV{}, err
    }
    volume, _ := strconv.ParseInt(strings.ReplaceAll(row[1], ",", ""), 10, 64)
    return OHLCV{
        Date:   date,
        Open:   cleanPrice(row[3]),
        High:   cleanPrice(row[4]),
        Low:    cleanPrice(row[5]),
        Close:  cleanPrice(row[6]),
        Volume: volume / 1000, // 轉換為張數（1張=1000股）
        Source: "twse",
        // AdjClose 需從 FinMind 補充
    }, nil
}
```

## 注意事項

1. TWSE **沒有 adj_close**，除權息還原價需從 FinMind `TaiwanStockPriceAdj` 取得
2. 無交易日（假日、停市）不會出現在 data 中
3. `stat != "OK"` 表示查詢失敗（股票代號錯誤或市場未開盤）
4. Rate limit：建議 1 req / 1.2 秒
