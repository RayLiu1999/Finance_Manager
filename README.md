# 個人財務觀測系統 (Personal Finance Manager)

[![Go Version](https://img.shields.io/badge/Go-1.23+-00ADD8?style=flat&logo=go)](https://go.dev/)
[![Vue Version](https://img.shields.io/badge/Vue-3.5+-4FC08D?style=flat&logo=vue.js)](https://vuejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat&logo=postgresql)](https://www.postgresql.org/)

這是一個專為投資者設計的個人財務管理系統，支持台股、美股（未來）的損益追蹤、資產快照與交易回測。

## 🌟 核心功能

- **Phase 1: 損益追蹤**
  - 加權平均成本（AVG）計算
  - 已實現與未實現損益概覽
  - 資產淨值趨勢圖（ECharts）
  - 現金流與財務目標追蹤
- **Phase 2: 回測引擎 (開發中)**
  - TWSE / FinMind 歷史資料自動同步
  - 自定義交易策略（MA 交叉、RSI 等）
  - 詳細績效報告（Sharpe Ratio, Max Drawdown）
- **Phase 3: 即時報價 (規劃中)**
  - Fugle WebSocket 即時行情整合
  - 美股 Polygon.io 支援

## 🛠 技術架構

系統採用 **Clean Architecture + DDD** 的綜合體，確保業務邏輯的穩定性與擴展性。

- **Frontend**: Vue 3 (Composition API) + Pinia + Vite + ECharts + UnoCSS
- **Backend**: C# .NET 10 + ASP.NET Core Minimal API + Clean Architecture + DDD + CQRS
- **Database**: PostgreSQL 18
- **Infra**: Docker Compose

詳情請參閱 [系統架構書](./docs/ARCHITECTURE.md)。

## 🚀 快速開始

### 前置要求
- Go 1.23+
- Node.js 20+
- Docker Desktop
- [sqlc](https://sqlc.dev/)
- [golang-migrate](https://github.com/golang-migrate/migrate)

### 步驟

1. **複製環境變數**
   ```bash
   cp .env.example .env
   ```

2. **啟動資料庫**
   ```bash
   docker compose up -d postgres
   ```

3. **執行 Migration**
   ```bash
   cd backend
   migrate -path internal/db/migrations -database "postgres://user:pass@localhost:5432/finance?sslmode=disable" up
   ```

4. **啟動後端**
   ```bash
   go run cmd/server/main.go
   ```

5. **啟動前端**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## 📂 目錄結構

```text
.
├── backend/            # Go 後端核心
├── frontend/           # Vue 3 前端核心
├── docs/               # 系統設計與規格文件
├── .github/            # AI Agents 與工作流配置
└── CLAUDE.md           # AI 助手工作手冊
```

## 📄 授權

[MIT License](./LICENSE)
