<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { usePortfolioStore } from '@/stores/portfolio'
import { useAssetsStore } from '@/stores/assets'
import { useCashflowStore } from '@/stores/cashflow'

const portfolioStore = usePortfolioStore()
const assetsStore = useAssetsStore()
const cashflowStore = useCashflowStore()

onMounted(() => {
  portfolioStore.fetchSummary()
  assetsStore.fetchAssets()
  cashflowStore.fetchCashflows()
})

const today = computed(() => {
  const d = new Date()
  return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`
})

const fmt = (n: number) => n.toLocaleString('zh-TW')
const fmtSigned = (n: number) => (n >= 0 ? `+${fmt(n)}` : fmt(n))

const unrealizedPnl = computed(() => portfolioStore.totalUnrealizedPnl)
const realizedPnl = computed(() => portfolioStore.totalRealizedPnl)

// ticker items
const tickerItems = [
  '2330 台積電 ▲723.00 +1.82%',
  '0050 元大台灣50 ▲168.62 +0.74%',
  'AAPL ▲199.80 +0.52%',
  '00878 國泰永續 ▼23.14 -0.18%',
  'TAIEX ▲22,847 +0.44%',
  'TWD/USD 31.42',
]

const allocationItems = [
  { label: '台股核心', pct: 44, cls: '' },
  { label: '高股息ETF', pct: 18, cls: 'green' },
  { label: '美股', pct: 28, cls: 'accent' },
  { label: '自由現金', pct: 10, cls: '' },
]
</script>

<template>
  <!-- TICKER -->
  <div class="ticker">
    <div class="ticker-inner">
      <span v-for="item in [...tickerItems, ...tickerItems]" :key="item">{{ item }}</span>
    </div>
  </div>

  <!-- HERO -->
  <section class="hero">
    <div class="hero-copy">
      <span class="issue-tag">{{ today }} — Daily Report</span>
      <h1>資產總覽</h1>
      <p>您的投資組合持續成長。台積電本月貢獻最高，整體倉位表現穩健。</p>
      <div class="hero-actions">
        <RouterLink to="/trades" class="btn btn-primary">+ 新增交易</RouterLink>
        <RouterLink to="/cashflow" class="btn btn-ghost">記錄現金流</RouterLink>
        <RouterLink to="/portfolio" class="btn btn-ghost">持倉分析 →</RouterLink>
      </div>
    </div>
    <div class="hero-kpis">
      <div class="kpi-block">
        <span>Total Net Worth</span>
        <strong>{{ fmt(assetsStore.latestNetWorth) }}</strong>
        <em>↑ +14.2% YTD</em>
      </div>
      <div class="kpi-block">
        <span>未實現損益</span>
        <strong :class="unrealizedPnl >= 0 ? 'up' : 'dn'">
          {{ fmtSigned(unrealizedPnl) }}
        </strong>
        <em>+7.28% 佔持倉</em>
      </div>
      <div class="kpi-block">
        <span>已實現損益</span>
        <strong :class="realizedPnl >= 0 ? 'up' : 'dn'">
          {{ fmtSigned(realizedPnl) }}
        </strong>
        <em>本年度累計</em>
      </div>
    </div>
  </section>

  <!-- MAIN GRID -->
  <div class="main-grid">
    <!-- LEFT: Chart + Holdings -->
    <div style="display:flex;flex-direction:column;gap:24px;">
      <!-- Net Worth Chart -->
      <div class="panel">
        <div class="panel-head">
          <h2>淨值走勢</h2>
          <span class="tag tag-yellow">6M +14.2%</span>
        </div>
        <div class="panel-body" style="padding-bottom:12px;">
          <svg viewBox="0 0 560 180" aria-hidden="true" style="width:100%;height:150px;">
            <line x1="0" y1="170" x2="560" y2="170" stroke="rgba(10,10,8,0.15)" stroke-width="1.5"/>
            <line x1="0" y1="110" x2="560" y2="110" stroke="rgba(10,10,8,0.08)" stroke-dasharray="6 6"/>
            <line x1="0" y1="50"  x2="560" y2="50"  stroke="rgba(10,10,8,0.08)" stroke-dasharray="6 6"/>
            <path d="M0 165 C70 155,130 140,190 126 C255 110,300 100,355 86 C415 70,460 76,508 60 C536 52,552 38,560 18 L560 172 L0 172 Z" fill="rgba(255,225,42,0.35)"/>
            <path d="M0 165 C70 155,130 140,190 126 C255 110,300 100,355 86 C415 70,460 76,508 60 C536 52,552 38,560 18" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>
            <circle cx="560" cy="18" r="6" fill="var(--yellow)" stroke="var(--ink)" stroke-width="2.5"/>
            <text x="0"   y="178" font-size="9" fill="rgba(10,10,8,0.45)" font-family="monospace">DEC</text>
            <text x="90"  y="178" font-size="9" fill="rgba(10,10,8,0.45)" font-family="monospace">JAN</text>
            <text x="190" y="178" font-size="9" fill="rgba(10,10,8,0.45)" font-family="monospace">FEB</text>
            <text x="290" y="178" font-size="9" fill="rgba(10,10,8,0.45)" font-family="monospace">MAR</text>
            <text x="390" y="178" font-size="9" fill="rgba(10,10,8,0.45)" font-family="monospace">APR</text>
            <text x="500" y="178" font-size="9" fill="rgba(10,10,8,0.45)" font-family="monospace">MAY</text>
          </svg>
        </div>
      </div>

      <!-- Holdings quick view -->
      <div class="panel">
        <div class="panel-head">
          <h2>持倉快覽</h2>
          <RouterLink to="/portfolio" class="btn btn-sm btn-ghost">完整分析 →</RouterLink>
        </div>
        <div class="t-head">
          <span>代號</span><span>均成本 → 現價</span><span>未實現損益</span><span>報酬率</span>
        </div>
        <div
          v-for="h in portfolioStore.summary?.holdings ?? []"
          :key="h.symbol"
          class="t-row"
        >
          <span><strong>{{ h.symbol }}</strong></span>
          <span class="mono">{{ h.avgCost }} → {{ h.currentPrice }}</span>
          <span :class="parseFloat(h.unrealizedPnl ?? '0') >= 0 ? 'up' : 'dn'">
            {{ fmtSigned(parseFloat(h.unrealizedPnl ?? '0')) }}
          </span>
          <span :class="parseFloat(h.unrealizedPnlPct ?? '0') >= 0 ? 'up' : 'dn'">
            {{ fmtSigned(parseFloat(h.unrealizedPnlPct ?? '0')) }}%
          </span>
        </div>
      </div>
    </div>

    <!-- MID: Allocation -->
    <div style="display:flex;flex-direction:column;gap:24px;">
      <div class="panel">
        <div class="panel-head">
          <h2>資產配置</h2>
          <span class="tag tag-yellow">4 類別</span>
        </div>
        <div class="bar-chart">
          <div v-for="item in allocationItems" :key="item.label" class="bc-row">
            <span class="bc-label">{{ item.label }}</span>
            <div class="bc-track">
              <div class="bc-fill" :class="item.cls" :style="{ width: item.pct + '%' }" />
            </div>
            <span class="bc-val mono">{{ item.pct }}%</span>
          </div>
        </div>
      </div>

      <!-- Recent Cashflow -->
      <div class="panel">
        <div class="panel-head">
          <h2>近期現金流</h2>
          <RouterLink to="/cashflow" class="btn btn-sm btn-ghost">全部 →</RouterLink>
        </div>
        <div
          v-for="c in cashflowStore.cashflows.slice(0, 5)"
          :key="c.id"
          class="cf-row"
        >
          <div class="cf-dot" :class="c.type === 'INCOME' ? 'pos' : 'neg'" />
          <span class="cf-name">{{ c.category }}</span>
          <span class="cf-amt" :class="c.type === 'INCOME' ? 'up' : 'dn'">
            {{ c.type === 'INCOME' ? '+' : '-' }}{{ parseFloat(c.amount).toLocaleString() }}
          </span>
          <span class="cf-date mono">{{ c.transactionDate.slice(5) }}</span>
        </div>
      </div>
    </div>

    <!-- RIGHT: Goals -->
    <div>
      <div class="panel">
        <div class="panel-head">
          <h2>財務目標</h2>
          <RouterLink to="/goals" class="btn btn-sm btn-ghost">全部 →</RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.issue-tag {
  display: inline-block;
  margin-bottom: 18px;
  padding: 6px 10px;
  background: var(--red);
  color: white;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

h1 {
  margin: 0 0 14px;
  font-family: "Bebas Neue", sans-serif;
  font-size: clamp(3.8rem, 7vw, 7.2rem);
  line-height: 0.9;
  letter-spacing: 0.02em;
}

.hero {
  display: grid;
  grid-template-columns: minmax(0,1fr) 420px;
  border: var(--border);
  box-shadow: var(--shadow);
  margin-bottom: 24px;
  background: var(--white);
}

.hero-copy {
  padding: 40px 40px 40px 36px;
  border-right: var(--border);
}

.hero-copy p {
  margin: 0 0 24px;
  font-size: 1.05rem;
  line-height: 1.72;
  max-width: 52ch;
  color: #3a3a32;
}

.hero-actions { display: flex; flex-wrap: wrap; gap: 12px; }

.hero-kpis { display: flex; flex-direction: column; }

.kpi-block {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 24px 28px;
  border-bottom: var(--border);
}
.kpi-block:last-child { border-bottom: 0; }
.kpi-block span {
  font-family: "DM Mono", monospace; font-size: 0.78rem;
  text-transform: uppercase; letter-spacing: 0.14em; opacity: 0.6;
}
.kpi-block strong {
  display: block; font-family: "Bebas Neue", sans-serif;
  font-size: 3rem; line-height: 1.05; letter-spacing: 0.04em; margin: 6px 0 4px;
}
.kpi-block em { font-style: normal; font-size: 0.85rem; font-weight: 700; }

.main-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 360px;
  gap: 24px;
}

.t-head, .t-row {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr 0.7fr;
  gap: 10px;
  padding: 12px 20px;
  font-size: 0.9rem;
}
.t-head {
  border-bottom: 2px solid var(--ink); background: var(--paper);
  font-family: "DM Mono", monospace; font-size: 0.75rem;
  text-transform: uppercase; letter-spacing: 0.1em;
}
.t-row { border-bottom: 1.5px solid rgba(10,10,8,0.15); }
.t-row:last-child { border-bottom: 0; }
.t-row:hover { background: rgba(255,225,42,0.12); }

.bar-chart { display: grid; gap: 14px; padding: 20px; }
.bc-row { display: grid; grid-template-columns: 110px minmax(0,1fr) 60px; align-items: center; gap: 12px; }
.bc-label { font-size: 0.88rem; font-weight: 700; text-align: right; }
.bc-track { height: 28px; background: rgba(10,10,8,0.08); border: 2px solid var(--ink); overflow: hidden; }
.bc-fill { height: 100%; background: var(--ink); }
.bc-fill.accent { background: var(--yellow); }
.bc-fill.green  { background: var(--green); }
.bc-val { font-family: "DM Mono", monospace; font-size: 0.82rem; font-weight: 700; }

.cf-row {
  display: flex; align-items: center; gap: 12px; padding: 14px 20px;
  border-bottom: 1.5px solid rgba(10,10,8,0.12);
}
.cf-row:last-child { border-bottom: 0; }
.cf-dot { width: 14px; height: 14px; border: 2.5px solid var(--ink); border-radius: 50%; flex-shrink: 0; }
.cf-dot.pos { background: var(--green); }
.cf-dot.neg { background: var(--red); }
.cf-name { flex: 1; font-weight: 700; font-size: 0.92rem; }
.cf-amt  { font-family: "DM Mono", monospace; font-size: 0.92rem; font-weight: 700; }
.cf-date { font-size: 0.78rem; color: #6a6a58; width: 40px; text-align: right; flex-shrink: 0; }

@media (max-width: 1200px) { .main-grid { grid-template-columns: 1fr 1fr; } }
@media (max-width: 980px) {
  .hero { grid-template-columns: 1fr; }
  .hero-copy { border-right: 0; border-bottom: var(--border); }
}
@media (max-width: 760px) {
  .main-grid { grid-template-columns: 1fr; }
}
</style>
