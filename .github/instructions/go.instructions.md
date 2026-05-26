---
applyTo: "backend/**/*.go"
---

# Go 後端編碼規範

## 基本原則

1. **架構分層不可越界**：`api/` → `domain/` → `db/`，禁止跨層 import
2. **domain 層零框架依賴**：`internal/domain/` 不得 import `github.com/gin-gonic/gin`
3. **所有函式必須接收 `ctx context.Context` 作為第一個參數**（main/init 除外）

## 錯誤處理

```go
// ✅ 正確：用 %w 保留錯誤鏈
return fmt.Errorf("GetTradeByID id=%d: %w", id, err)

// ❌ 錯誤：丟失原始錯誤資訊
return errors.New("failed to get trade")

// ✅ 錯誤判斷用 errors.Is / errors.As
if errors.Is(err, domain.ErrTradeNotFound) { ... }
```

## 命名規範

- Package：全小寫，不含底線（`api`, `domain`, `provider`）
- Interface：名詞，不加 `-er` 前綴（`PriceProvider`，非 `PriceGetter`）
- struct 欄位：大寫開頭 CamelCase
- 常數：全大寫 + 底線（`TWFeeBuyRate`）
- 測試函式：`Test{FuncName}_{Scenario}`（`TestCreateTrade_Success`）

## Handler 規範

```go
// 完整的 handler 必須包含：
// 1. JSON binding
// 2. 業務呼叫（傳 ctx）
// 3. 錯誤映射（handleServiceError）
// 4. 成功 response
func (h *Handler) CreateXxx(c *gin.Context) {
    var req XxxRequest
    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": gin.H{
            "code": "INVALID_REQUEST", "message": err.Error(),
        }})
        return
    }
    result, err := h.svc.Create(c.Request.Context(), req.toDomain())
    if err != nil {
        handleServiceError(c, err)
        return
    }
    c.JSON(http.StatusCreated, gin.H{"data": result})
}
```

## 結構體設計

```go
// 依賴透過 interface 注入
type Handler struct {
    svc TradeServiceInterface  // interface，不是具體 struct
    log *slog.Logger
}

// 建構函式
func NewHandler(svc TradeServiceInterface) *Handler {
    return &Handler{svc: svc, log: slog.Default()}
}
```

## 日誌

```go
// 使用 slog，必須帶 ctx，必須使用 key-value 格式
slog.InfoContext(ctx, "trade created", "trade_id", id, "symbol", symbol)
slog.WarnContext(ctx, "slow query", "duration_ms", elapsed.Milliseconds())
slog.ErrorContext(ctx, "db error", "err", err, "query", "GetTradeByID")

// 禁止 log.Printf、fmt.Println
```

## 測試

```go
// Table-driven tests
func TestCalculateAvgCost(t *testing.T) {
    tests := []struct {
        name     string
        current  float64
        currentQ float64
        buyPrice float64
        buyQ     float64
        want     float64
    }{
        {"first purchase", 0, 0, 100, 10, 100},
        {"average down",  100, 10, 80, 10, 90},
        {"average up",    80, 10, 100, 10, 90},
    }
    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            got := CalculateAvgCost(tt.current, tt.currentQ, tt.buyPrice, tt.buyQ)
            if math.Abs(got-tt.want) > 0.001 {
                t.Errorf("got %.4f, want %.4f", got, tt.want)
            }
        })
    }
}
```

## 禁止事項

- `SELECT *` 在任何 SQL 查詢中
- 在 struct 中儲存 `context.Context`
- `panic` 在 handler 或 domain 層（只在 `main` 初始化失敗時允許）
- hardcode 任何 API key、密碼、DB 連線字串
- 回傳含有 PostgreSQL 錯誤詳情或 stack trace 的 HTTP response
