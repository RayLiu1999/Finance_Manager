// ============================================================
// API Types — mirrors backend DTOs exactly
// All numeric fields are strings to avoid JS float precision issues
// ============================================================

// ── Pagination ──────────────────────────────────────────────

export interface PaginationMeta {
  total: number
  page: number
  limit: number
}

export interface PagedResponse<T> {
  data: T[]
  meta: PaginationMeta
}

export interface SingleResponse<T> {
  data: T
}

export interface ErrorResponse {
  error: {
    code: string
    message: string
  }
}

// ── Trade ───────────────────────────────────────────────────

export type TradeType = 'BUY' | 'SELL'
export type Market = 'TW' | 'US' | 'ETF'
export interface TradeDto {
  id: string
  symbol: string
  market: Market
  tradeDate: string      // ISO date string
  tradeType: TradeType
  quantity: string       // decimal string
  price: string          // decimal string
  fee: string            // decimal string
  tax: string            // decimal string
  totalAmount: string    // decimal string
  note: string | null
  createdAt: string
}

export interface PlaceTradeRequest {
  symbol: string
  market: Market
  tradeDate: string
  tradeType: TradeType
  quantity: string
  price: string
  fee?: string
  tax?: string
  note?: string
}

export interface UpdateTradeRequest {
  tradeDate: string
  quantity: string
  price: string
  fee?: string
  tax?: string
  note?: string
}

export interface GetTradesQuery {
  symbol?: string
  market?: Market
  page?: number
  limit?: number
}

// ── Portfolio ───────────────────────────────────────────────

export interface PortfolioHoldingDto {
  symbol: string
  market: Market
  quantity: string
  avgCost: string
  currentPrice: string | null
  marketValue: string | null
  unrealizedPnl: string | null
  unrealizedPnlPct: string | null
  realizedPnl: string
}

export interface PortfolioSummaryDto {
  totalMarketValue: string
  totalCost: string
  totalUnrealizedPnl: string
  totalRealizedPnl: string
  holdings: PortfolioHoldingDto[]
}

export interface PnlReportDto {
  symbol: string
  market: Market
  realizedPnl: string
  totalFee: string
  totalTax: string
}

// ── Asset ───────────────────────────────────────────────────

export interface AssetDto {
  id: string
  snapshotDate: string   // YYYY-MM-DD
  totalAsset: string
  totalLiability: string
  netWorth: string
  note: string | null
  createdAt: string
}

export interface CreateAssetRequest {
  snapshotDate: string
  totalAsset: string
  totalLiability: string
  note?: string
}

// ── Cashflow ─────────────────────────────────────────────────

export type CashflowType = 'INCOME' | 'EXPENSE' | 'INVEST'

export interface CashflowDto {
  id: string
  transactionDate: string
  type: CashflowType
  category: string
  amount: string
  description: string | null
  createdAt: string
}

export interface CreateCashflowRequest {
  transactionDate: string
  type: CashflowType
  category: string
  amount: string
  description?: string
}

export interface GetCashflowsQuery {
  year?: number
  month?: number
  category?: string
  page?: number
  limit?: number
}

// ── Goal ─────────────────────────────────────────────────────

export type GoalStatus = 'ACTIVE' | 'COMPLETED' | 'PAUSED'

export interface GoalDto {
  id: string
  name: string
  targetAmount: string
  currentAmount: string
  targetDate: string | null
  status: GoalStatus
  progressPct: string    // 0–100 decimal string
  note: string | null
  createdAt: string
}

export interface CreateGoalRequest {
  name: string
  targetAmount: string
  currentAmount?: string
  targetDate?: string
  note?: string
}

export interface UpdateGoalRequest {
  currentAmount?: string
  status?: GoalStatus
  note?: string
}
