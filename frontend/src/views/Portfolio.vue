<script setup lang="ts">
import { onMounted } from 'vue'
import { usePortfolioStore } from '@/stores/portfolio'
import StatCard from '@/components/ui/StatCard.vue'

const store = usePortfolioStore()

onMounted(() => {
  store.fetchSummary()
  store.fetchPnl()
})

const fmt = (n: number) => n.toLocaleString('zh-TW')
const fmtSigned = (n: number) => (n >= 0 ? `+${fmt(n)}` : fmt(n))
const pctClass = (s: string | null) => parseFloat(s ?? '0') >= 0 ? 'up' : 'dn'
const pctFmt = (s: string | null) => {
  const v = parseFloat(s ?? '0')
  return (v >= 0 ? '+' : '') + v.toFixed(2) + '%'
}
</script>

<template>
  <!-- SUMMARY STRIP -->
  <div class="summary-strip">
    <StatCard label="投資組合總值" :value="'NT$' + fmt(store.totalMarketValue)" />
    <StatCard
      label="未實現損益"
      :value="fmtSigned(store.totalUnrealizedPnl)"
      :sub-class="store.totalUnrealizedPnl >= 0 ? 'up' : 'dn'"
    />
    <StatCard
      label="已實現損益"
      :value="fmtSigned(store.totalRealizedPnl)"
      :sub-class="store.totalRealizedPnl >= 0 ? 'up' : 'dn'"
    />
    <StatCard label="持股數量" :value="String(store.summary?.holdings?.length ?? 0)" sub="支" />
    <StatCard label="總投入成本" :value="'NT$' + fmt(parseFloat(store.summary?.totalCost ?? '0'))" />
  </div>

  <!-- MAIN LAYOUT -->
  <div class="port-grid">
    <!-- Holdings Table -->
    <div class="panel">
      <div class="panel-head">
        <h2>持倉明細</h2>
        <span class="tag tag-yellow">{{ store.summary?.holdings?.length ?? 0 }} 檔</span>
      </div>
      <div class="tbl-head holdings-cols">
        <span>股票</span>
        <span>持股數</span>
        <span>均成本</span>
        <span>現價</span>
        <span>市值</span>
        <span>未實現損益</span>
        <span>報酬率</span>
      </div>
      <div v-if="store.loading" class="panel-body mono" style="opacity:0.5;">載入中...</div>
      <div
        v-for="h in store.summary?.holdings ?? []"
        :key="h.symbol"
        class="tbl-row holdings-cols"
      >
        <span>
          <strong>{{ h.symbol }}</strong>
          <span class="market-tag">{{ h.market }}</span>
        </span>
        <span class="mono">{{ parseFloat(h.quantity).toLocaleString() }}</span>
        <span class="mono">{{ parseFloat(h.avgCost).toLocaleString() }}</span>
        <span class="mono">{{ h.currentPrice ? parseFloat(h.currentPrice).toLocaleString() : '—' }}</span>
        <span class="mono">{{ h.marketValue ? fmt(parseFloat(h.marketValue)) : '—' }}</span>
        <span :class="pctClass(h.unrealizedPnl)">
          {{ h.unrealizedPnl ? fmtSigned(parseFloat(h.unrealizedPnl)) : '—' }}
        </span>
        <span :class="pctClass(h.unrealizedPnlPct)">
          {{ pctFmt(h.unrealizedPnlPct) }}
        </span>
      </div>
    </div>

    <!-- Right Sidebar: Allocation donut (placeholder) + PnL -->
    <div style="display:flex;flex-direction:column;gap:24px;">
      <div class="panel">
        <div class="panel-head"><h2>市場分佈</h2></div>
        <div class="panel-body">
          <!-- placeholder bar chart by market -->
          <div v-for="h in store.summary?.holdings ?? []" :key="h.symbol" class="alloc-row">
            <span class="alloc-label">{{ h.symbol }}</span>
            <div class="alloc-track">
              <div
                class="alloc-fill"
                :style="{
                  width: store.totalMarketValue
                    ? (parseFloat(h.marketValue ?? '0') / store.totalMarketValue * 100).toFixed(1) + '%'
                    : '0%'
                }"
              />
            </div>
            <span class="mono" style="font-size:0.8rem;min-width:36px;text-align:right;">
              {{
                store.totalMarketValue
                  ? (parseFloat(h.marketValue ?? '0') / store.totalMarketValue * 100).toFixed(1) + '%'
                  : '—'
              }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- REALIZED PNL TABLE -->
  <div class="panel">
    <div class="panel-head">
      <h2>已實現損益明細</h2>
      <span class="tag tag-black">{{ store.pnlReport.length }} 筆</span>
    </div>
    <div class="tbl-head pnl-cols">
      <span>股票</span>
      <span>市場</span>
      <span>已實現損益</span>
      <span>總手續費</span>
    </div>
    <div
      v-for="p in store.pnlReport"
      :key="p.symbol"
      class="tbl-row pnl-cols"
    >
      <span><strong>{{ p.symbol }}</strong></span>
      <span><span class="tag tag-yellow">{{ p.market }}</span></span>
      <span :class="parseFloat(p.realizedPnl) >= 0 ? 'up' : 'dn'">
        {{ fmtSigned(parseFloat(p.realizedPnl)) }}
      </span>
      <span class="mono">{{ parseFloat(p.totalFee).toLocaleString() }}</span>
    </div>
  </div>
</template>

<style scoped>
.summary-strip {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  border: var(--border);
  box-shadow: var(--shadow);
  margin-bottom: 24px;
  background: var(--white);
}

.port-grid {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 24px;
  margin-bottom: 24px;
}

.holdings-cols { grid-template-columns: 2fr 1fr 1fr 1fr 1fr 1fr 100px; }
.pnl-cols      { grid-template-columns: 120px 1fr 1fr 1fr; }

.market-tag {
  display: inline-block;
  margin-left: 6px;
  font-size: 0.68rem;
  font-family: "DM Mono", monospace;
  opacity: 0.55;
  text-transform: uppercase;
}

.alloc-row {
  display: grid;
  grid-template-columns: 70px minmax(0,1fr) 50px;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.alloc-label { font-weight: 700; font-size: 0.88rem; text-align: right; }
.alloc-track { height: 22px; border: 2px solid var(--ink); background: rgba(10,10,8,0.06); overflow: hidden; }
.alloc-fill  { height: 100%; background: var(--ink); }

@media (max-width: 1200px) {
  .port-grid { grid-template-columns: 1fr; }
  .summary-strip { grid-template-columns: repeat(3,1fr); }
}
@media (max-width: 760px) {
  .holdings-cols { grid-template-columns: 2fr 1fr 1fr; }
  .summary-strip { grid-template-columns: 1fr 1fr; }
}
</style>
