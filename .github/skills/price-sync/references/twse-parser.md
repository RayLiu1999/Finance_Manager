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

```csharp
private static DateOnly ParseTwseDate(string dateStr)
{
    // 民國年 113/01/02 → 西元 2024/01/02
    var parts = dateStr.Split('/');
    var year = int.Parse(parts[0]) + 1911;
    return DateOnly.Parse($"{year}/{parts[1]}/{parts[2]}");
}

private static decimal CleanPrice(string s)
{
    s = s.Trim().Replace(",", "");
    return s is "--" or "" ? 0 : decimal.Parse(s);
}

private static PriceBar ParseTwseRow(string[] row)
{
    var date   = ParseTwseDate(row[0]);
    var volume = long.Parse(row[1].Replace(",", "")) / 1000; // 轉換為張數（1張=1000股）
    return new PriceBar(
        Date:     date,
        Open:     CleanPrice(row[3]),
        High:     CleanPrice(row[4]),
        Low:      CleanPrice(row[5]),
        Close:    CleanPrice(row[6]),
        Volume:   volume,
        AdjClose: 0,  // 需從 FinMind 補充
        Source:   "twse"
    );
}
```

## 注意事項

1. TWSE **沒有 adj_close**，除權息還原價需從 FinMind `TaiwanStockPriceAdj` 取得
2. 無交易日（假日、停市）不會出現在 data 中
3. `stat != "OK"` 表示查詢失敗（股票代號錯誤或市場未開盤）
4. Rate limit：建議 1 req / 1.2 秒
