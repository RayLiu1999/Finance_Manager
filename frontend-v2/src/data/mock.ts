/**
 * Mock 靜態資料 — 移植自 templates/template1/data.js
 * 採用 TypeScript 型別化，待後端 API 完成後可直接替換
 */
import type { PortfolioData, Holding } from '@/types'

// 台幣 / 美元匯率
const FX = 32.3

// ── 持股資料（原始）──────────────────────────────────────────
const rawHoldings = [
  { id: '2330', name: '台積電', enName: 'TSMC', market: 'TW' as const, sector: '半導體', color: '#e11d48', shares: 1200, avg: 612.0, price: 1085.0, day: 1.45 },
  { id: '2317', name: '鴻海', enName: 'Hon Hai', market: 'TW' as const, sector: '電子代工', color: '#0ea5e9', shares: 3000, avg: 102.5, price: 178.5, day: -0.84 },
  { id: '2454', name: '聯發科', enName: 'MediaTek', market: 'TW' as const, sector: '半導體', color: '#8b5cf6', shares: 400, avg: 880.0, price: 1320.0, day: 2.31 },
  { id: '2412', name: '中華電', enName: 'Chunghwa', market: 'TW' as const, sector: '電信', color: '#10b981', shares: 2000, avg: 118.0, price: 127.5, day: 0.39 },
  { id: '0050', name: '元大台灣50', enName: 'ETF 0050', market: 'TW' as const, sector: 'ETF', color: '#f59e0b', shares: 1500, avg: 142.0, price: 196.8, day: 0.92 },
  { id: '2308', name: '台達電', enName: 'Delta', market: 'TW' as const, sector: '電子零組件', color: '#06b6d4', shares: 600, avg: 312.0, price: 408.0, day: -1.12 },
  { id: 'NVDA', name: '輝達', enName: 'NVIDIA', market: 'US' as const, sector: '半導體', color: '#22c55e', shares: 50, avg: 98.4, price: 168.2, day: 3.10 },
  { id: 'AAPL', name: '蘋果', enName: 'Apple', market: 'US' as const, sector: '消費電子', color: '#64748b', shares: 60, avg: 178.0, price: 224.5, day: 0.55 },
]

// 計算衍生欄位
const holdingsWithCalc = rawHoldings.map((h) => {
  const fx = h.market === 'US' ? FX : 1
  const cost = h.shares * h.avg * fx
  const value = h.shares * h.price * fx
  const pnl = value - cost
  const pnlPct = (h.price / h.avg - 1) * 100
  const dayPnl = value * (h.day / 100)
  return { ...h, cost, value, pnl, pnlPct, dayPnl, weight: 0 }
})

const totalValue = holdingsWithCalc.reduce((s, h) => s + h.value, 0)
const totalCost = holdingsWithCalc.reduce((s, h) => s + h.cost, 0)
const unrealized = totalValue - totalCost
const dayPnl = holdingsWithCalc.reduce((s, h) => s + h.dayPnl, 0)
const cash = 486_000
const netWorth = totalValue + cash

// 計算持倉權重
const holdings: Holding[] = holdingsWithCalc.map((h) => ({
  ...h,
  weight: (h.value / totalValue) * 100,
}))

// ── 資產淨值趨勢（12 個月）────────────────────────────────────
const months = ['7月', '8月', '9月', '10月', '11月', '12月', '1月', '2月', '3月', '4月', '5月', '6月']
const trend = [4.62, 4.71, 4.55, 4.88, 5.12, 5.04, 5.39, 5.66, 5.51, 5.92, 6.18, 6.47].map(
  (v, i) => ({
    month: months[i],
    value: v * 1e6,
    cost: (4.2 + i * 0.12) * 1e6,
  })
)

// ── 已實現損益（近 6 個月）───────────────────────────────────
const realized = [
  { month: '1月', value: 38_200 },
  { month: '2月', value: -12_400 },
  { month: '3月', value: 56_800 },
  { month: '4月', value: 21_500 },
  { month: '5月', value: 74_300 },
  { month: '6月', value: 43_900 },
]
const realizedTotal = realized.reduce((s, r) => s + r.value, 0)

// ── 產業別分布（從持股計算）──────────────────────────────────
const sectorMap: Record<string, number> = {}
holdings.forEach((h) => {
  sectorMap[h.sector] = (sectorMap[h.sector] || 0) + h.value
})
const sectors = Object.entries(sectorMap)
  .map(([name, value]) => ({ name, value }))
  .sort((a, b) => b.value - a.value)

// ── 現金流（本月瀑布圖）─────────────────────────────────────
const cashflow = [
  { label: '月初現金', en: 'Opening', type: 'base' as const, value: 412_000 },
  { label: '薪資收入', en: 'Salary', type: 'in' as const, value: 96_000 },
  { label: '股息', en: 'Dividend', type: 'in' as const, value: 28_400 },
  { label: '已實現獲利', en: 'Realized', type: 'in' as const, value: 43_900 },
  { label: '生活支出', en: 'Living', type: 'out' as const, value: -52_300 },
  { label: '加碼投入', en: 'Invested', type: 'out' as const, value: -42_000 },
  { label: '月底現金', en: 'Closing', type: 'total' as const, value: 486_000 },
]

// ── 財務目標 ────────────────────────────────────────────────
const goals = [
  { name: '緊急備用金', en: 'Emergency Fund', target: 600_000, current: 486_000, color: 'var(--accent)' },
  { name: '資產淨值 1,000 萬', en: 'Net Worth 10M', target: 10_000_000, current: netWorth, color: 'var(--up)' },
  { name: '年度股息 30 萬', en: 'Annual Dividend', target: 300_000, current: 184_200, color: 'oklch(64% 0.13 250)' },
]

// ── 近期交易 ────────────────────────────────────────────────
const txns = [
  { date: '06/05', side: 'buy' as const, id: 'NVDA', name: '輝達', shares: 10, price: 165.4, market: 'US' as const },
  { date: '06/03', side: 'sell' as const, id: '2308', name: '台達電', shares: 200, price: 405.0, market: 'TW' as const },
  { date: '05/28', side: 'buy' as const, id: '0050', name: '元大台灣50', shares: 300, price: 194.2, market: 'TW' as const },
  { date: '05/21', side: 'div' as const, id: '2412', name: '中華電', shares: 0, price: 0, amount: 9100, market: 'TW' as const },
  { date: '05/15', side: 'buy' as const, id: '2454', name: '聯發科', shares: 100, price: 1290.0, market: 'TW' as const },
]

// ── 回測示範資料 ─────────────────────────────────────────────
const generateEquity = () => {
  const pts: { i: number; strat: number; bench: number }[] = []
  let v = 1_000_000
  let b = 1_000_000
  // 使用固定種子模擬，確保 SSR/CSR 一致
  const pseudo = (i: number, offset: number) =>
    Math.sin(i * 127.1 + offset) * 0.5 + 0.5
  for (let i = 0; i <= 60; i++) {
    v *= 1 + (Math.sin(i / 7) * 0.018 + 0.012 + (pseudo(i, 1) - 0.5) * 0.02)
    b *= 1 + (Math.sin(i / 9) * 0.012 + 0.006 + (pseudo(i, 2) - 0.5) * 0.015)
    pts.push({ i, strat: Math.round(v), bench: Math.round(b) })
  }
  return pts
}

// ── 匯出完整資料集 ────────────────────────────────────────────
export const mockData: PortfolioData = {
  holdings,
  fx: FX,
  totalValue,
  totalCost,
  unrealized,
  dayPnl,
  cash,
  netWorth,
  trend,
  realized,
  realizedTotal,
  sectors,
  cashflow,
  goals,
  txns,
  backtest: {
    strategy: 'MA 20/60 黃金交叉 + RSI < 70',
    period: '2021-01 ~ 2025-12',
    equity: generateEquity(),
    stats: {
      cagr: 24.8,
      sharpe: 1.62,
      maxdd: -18.4,
      winrate: 58.3,
      trades: 142,
      profit: 168.0,
    },
  },
}
