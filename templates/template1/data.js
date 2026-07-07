/* ============================================================
   Mock data — 個人財務系統
   ============================================================ */
(function () {
  // ---- Holdings (台股 + 美股) ----
  const holdings = [
    { id: '2330', name: '台積電', enName: 'TSMC', market: 'TW', sector: '半導體', color: '#e11d48',
      shares: 1200, avg: 612.0, price: 1085.0, day: 1.45 },
    { id: '2317', name: '鴻海', enName: 'Hon Hai', market: 'TW', sector: '電子代工', color: '#0ea5e9',
      shares: 3000, avg: 102.5, price: 178.5, day: -0.84 },
    { id: '2454', name: '聯發科', enName: 'MediaTek', market: 'TW', sector: '半導體', color: '#8b5cf6',
      shares: 400, avg: 880.0, price: 1320.0, day: 2.31 },
    { id: '2412', name: '中華電', enName: 'Chunghwa', market: 'TW', sector: '電信', color: '#10b981',
      shares: 2000, avg: 118.0, price: 127.5, day: 0.39 },
    { id: '0050', name: '元大台灣50', enName: 'ETF 0050', market: 'TW', sector: 'ETF', color: '#f59e0b',
      shares: 1500, avg: 142.0, price: 196.8, day: 0.92 },
    { id: '2308', name: '台達電', enName: 'Delta', market: 'TW', sector: '電子零組件', color: '#06b6d4',
      shares: 600, avg: 312.0, price: 408.0, day: -1.12 },
    { id: 'NVDA', name: '輝達', enName: 'NVIDIA', market: 'US', sector: '半導體', color: '#22c55e',
      shares: 50, avg: 98.4, price: 168.2, day: 3.10 },
    { id: 'AAPL', name: '蘋果', enName: 'Apple', market: 'US', sector: '消費電子', color: '#64748b',
      shares: 60, avg: 178.0, price: 224.5, day: 0.55 },
  ];

  // fx for US → TWD display (positions stored native; we compute TWD value)
  const FX = 32.3;

  holdings.forEach(h => {
    const fx = h.market === 'US' ? FX : 1;
    h.cost = h.shares * h.avg * fx;          // total cost in TWD
    h.value = h.shares * h.price * fx;        // market value in TWD
    h.pnl = h.value - h.cost;                 // unrealized P&L TWD
    h.pnlPct = (h.price / h.avg - 1) * 100;   // return %
    h.dayPnl = h.value * (h.day / 100);       // today's P&L TWD
  });

  const totalValue = holdings.reduce((s, h) => s + h.value, 0);
  const totalCost = holdings.reduce((s, h) => s + h.cost, 0);
  const unrealized = totalValue - totalCost;
  const dayPnl = holdings.reduce((s, h) => s + h.dayPnl, 0);
  const cash = 486000;
  const netWorth = totalValue + cash;
  holdings.forEach(h => h.weight = (h.value / totalValue) * 100);

  // ---- Net-worth trend (12 months) ----
  const months = ['7月','8月','9月','10月','11月','12月','1月','2月','3月','4月','5月','6月'];
  const trend = [4.62, 4.71, 4.55, 4.88, 5.12, 5.04, 5.39, 5.66, 5.51, 5.92, 6.18, 6.47]
    .map((v, i) => ({ month: months[i], value: v * 1e6, cost: (4.2 + i * 0.12) * 1e6 }));

  // ---- Realized P&L (closed trades, last 6 months) ----
  const realized = [
    { month: '1月', value: 38200 },
    { month: '2月', value: -12400 },
    { month: '3月', value: 56800 },
    { month: '4月', value: 21500 },
    { month: '5月', value: 74300 },
    { month: '6月', value: 43900 },
  ];
  const realizedTotal = realized.reduce((s, r) => s + r.value, 0);

  // ---- Sector allocation ----
  const sectorMap = {};
  holdings.forEach(h => { sectorMap[h.sector] = (sectorMap[h.sector] || 0) + h.value; });
  const sectors = Object.entries(sectorMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // ---- Cash flow (waterfall, this month) ----
  const cashflow = [
    { label: '月初現金', en: 'Opening', type: 'base', value: 412000 },
    { label: '薪資收入', en: 'Salary', type: 'in', value: 96000 },
    { label: '股息', en: 'Dividend', type: 'in', value: 28400 },
    { label: '已實現獲利', en: 'Realized', type: 'in', value: 43900 },
    { label: '生活支出', en: 'Living', type: 'out', value: -52300 },
    { label: '加碼投入', en: 'Invested', type: 'out', value: -42000 },
    { label: '月底現金', en: 'Closing', type: 'total', value: 486000 },
  ];

  // ---- Financial goals ----
  const goals = [
    { name: '緊急備用金', en: 'Emergency Fund', target: 600000, current: 486000, color: 'var(--accent)' },
    { name: '資產淨值 1,000 萬', en: 'Net Worth 10M', target: 10000000, current: netWorth, color: 'var(--up)' },
    { name: '年度股息 30 萬', en: 'Annual Dividend', target: 300000, current: 184200, color: 'oklch(64% 0.13 250)' },
  ];

  // ---- Recent transactions ----
  const txns = [
    { date: '06/05', side: 'buy', id: 'NVDA', name: '輝達', shares: 10, price: 165.4, market: 'US' },
    { date: '06/03', side: 'sell', id: '2308', name: '台達電', shares: 200, price: 405.0, market: 'TW' },
    { date: '05/28', side: 'buy', id: '0050', name: '元大台灣50', shares: 300, price: 194.2, market: 'TW' },
    { date: '05/21', side: 'div', id: '2412', name: '中華電', shares: 0, price: 0, amount: 9100, market: 'TW' },
    { date: '05/15', side: 'buy', id: '2454', name: '聯發科', shares: 100, price: 1290.0, market: 'TW' },
  ];

  // ---- Backtest demo result ----
  const bt = {
    strategy: 'MA 20/60 黃金交叉 + RSI < 70',
    period: '2021-01 ~ 2025-12',
    equity: (() => {
      const pts = []; let v = 1000000, b = 1000000;
      for (let i = 0; i <= 60; i++) {
        v *= 1 + (Math.sin(i / 7) * 0.018 + 0.012 + (Math.random() - 0.5) * 0.02);
        b *= 1 + (Math.sin(i / 9) * 0.012 + 0.006 + (Math.random() - 0.5) * 0.015);
        pts.push({ i, strat: Math.round(v), bench: Math.round(b) });
      }
      return pts;
    })(),
    stats: {
      cagr: 24.8, sharpe: 1.62, maxdd: -18.4, winrate: 58.3, trades: 142, profit: 168.0,
    },
  };

  window.DATA = {
    holdings, FX, totalValue, totalCost, unrealized, dayPnl, cash, netWorth,
    trend, realized, realizedTotal, sectors, cashflow, goals, txns, bt,
  };
})();
