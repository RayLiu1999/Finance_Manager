# Go Handler 模板

## Handler Struct

```go
type Handler struct {
    svc ServiceInterface
}

func NewHandler(svc ServiceInterface) *Handler {
    return &Handler{svc: svc}
}
```

## CREATE Handler

```go
func (h *Handler) Create(c *gin.Context) {
    var req CreateRequest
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

## LIST Handler（支援分頁）

```go
func (h *Handler) List(c *gin.Context) {
    page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
    limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
    if page < 1 { page = 1 }
    if limit > 100 { limit = 100 }

    items, total, err := h.svc.List(c.Request.Context(), page, limit)
    if err != nil {
        handleServiceError(c, err)
        return
    }
    c.JSON(http.StatusOK, gin.H{
        "data": items,
        "meta": gin.H{"total": total, "page": page, "limit": limit},
    })
}
```

## 錯誤映射函式

```go
func handleServiceError(c *gin.Context, err error) {
    switch {
    case errors.Is(err, domain.ErrNotFound):
        c.JSON(http.StatusNotFound, gin.H{"error": gin.H{
            "code": "NOT_FOUND", "message": "資源不存在",
        }})
    case errors.Is(err, domain.ErrInvalidInput):
        c.JSON(http.StatusBadRequest, gin.H{"error": gin.H{
            "code": "INVALID_INPUT", "message": err.Error(),
        }})
    default:
        slog.ErrorContext(c.Request.Context(), "unhandled service error", "err", err)
        c.JSON(http.StatusInternalServerError, gin.H{"error": gin.H{
            "code": "INTERNAL_ERROR", "message": "伺服器錯誤",
        }})
    }
}
```
