// 全域型別定義 — 移植自 templates/template1/data.js

/** 市場別 */
export type Market = 'TW' | 'US'

/** 交易方向 */
export type TradeSide = 'buy' | 'sell' | 'div'

/** 強調色主題 */
export type AccentColor = 'amber' | 'blue' | 'emerald' | 'violet'

/** 明暗主題 */
export type ThemeMode = 'light' | 'dark'

/** 資訊密度 */
export type DensityMode = 'compact' | 'regular' | 'comfy'

/** 儀表板佈局 */
export type DashboardLayout = 'focus' | 'grid' | 'compact'

/** 持股資料 */
export interface Holding {
  id: string
  name: string
  enName: string
  market: Market
  sector: string
  color: string
  shares: number
  avg: number
  price: number
  day: number
  // 計算欄位
  cost: number
  value: number
  pnl: number
  pnlPct: number
  dayPnl: number
  weight: number
}

/** 資產淨值趨勢點 */
export interface TrendPoint {
  month: string
  value: number
  cost: number
}

/** 已實現損益月度 */
export interface RealizedPoint {
  month: string
  value: number
}

/** 產業別 */
export interface Sector {
  name: string
  value: number
}

/** 現金流項目 */
export interface CashFlowItem {
  label: string
  en: string
  type: 'base' | 'in' | 'out' | 'total'
  value: number
}

/** 財務目標 */
export interface Goal {
  name: string
  en: string
  target: number
  current: number
  color: string
}

/** 近期交易記錄 */
export interface Transaction {
  date: string
  side: TradeSide
  id: string
  name: string
  shares: number
  price: number
  market: Market
  amount?: number
}

/** 回測數據點 */
export interface EquityPoint {
  i: number
  strat: number
  bench: number
}

/** 回測統計 */
export interface BacktestStats {
  cagr: number
  sharpe: number
  maxdd: number
  winrate: number
  trades: number
  profit: number
}

/** 完整 Mock 資料集 */
export interface PortfolioData {
  holdings: Holding[]
  fx: number
  totalValue: number
  totalCost: number
  unrealized: number
  dayPnl: number
  cash: number
  netWorth: number
  trend: TrendPoint[]
  realized: RealizedPoint[]
  realizedTotal: number
  sectors: Sector[]
  cashflow: CashFlowItem[]
  goals: Goal[]
  txns: Transaction[]
  backtest: {
    strategy: string
    period: string
    equity: EquityPoint[]
    stats: BacktestStats
  }
}
