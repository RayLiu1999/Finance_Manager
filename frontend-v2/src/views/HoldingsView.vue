<script setup lang="ts">
/**
 * HoldingsView — 持股明細頁
 * 移植自 template1 的 Holdings 元件
 */
import { ref, computed } from 'vue'
import { usePortfolioStore } from '@/stores/portfolio'
import { fmtNum, signed } from '@/composables/useEChart'
import KpiCard from '@/components/ui/KpiCard.vue'
import SectionCard from '@/components/ui/SectionCard.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const store = usePortfolioStore()

const market = ref('全部')
const sort = ref<'weight' | 'pnl' | 'pct'>('weight')

const filteredRows = computed(() => {
  let rows = store.holdings.filter((h) => {
    if (market.value === '台股') return h.market === 'TW'
    if (market.value === '美股') return h.market === 'US'
    return true
  })
  return rows.slice().sort((a, b) => {
    if (sort.value === 'weight') return b.weight - a.weight
    if (sort.value === 'pnl') return b.pnl - a.pnl
    return b.pnlPct - a.pnlPct
  })
})
</script>

<template>
  <div class="view">
    <!-- KPI Row -->
    <div class="grid" style="grid-template-columns: repeat(4, 1fr); margin-bottom: 16px;">
      <KpiCard label="持股市值" en="Market Value" icon="holdings" :value="fmtNum(store.totalValue)" :delta="store.unrealized / store.totalCost * 100" />
      <KpiCard label="投入成本" en="Cost Basis" icon="wallet" :value="fmtNum(store.totalCost)" :delta-text="`${store.holdings.length} 檔持股`" />
      <KpiCard label="未實現損益" en="Unrealized" icon="trend" :value="signed(store.unrealized).replace('$', '')" :delta="store.unrealized / store.totalCost * 100" />
      <KpiCard label="今日損益" en="Today" icon="zap" :value="signed(store.dayPnl).replace('$', '')" :delta-text="(store.dayPnl / store.totalValue * 100).toFixed(2) + '%'" />
    </div>

    <SectionCard
      title="持股明細" en="Holdings"
      sub="加權平均成本 (AVG) 計價 · 美股以匯率 32.3 換算台幣"
    >
      <template #action>
        <div style="display: flex; gap: 10px;">
          <div class="pill-tabs">
            <button
              v-for="m in ['全部', '台股', '美股']"
              :key="m"
              :class="['pill-tab', { active: market === m }]"
              style="font-family: var(--font-ui);"
              @click="market = m"
            >{{ m }}</button>
          </div>
          <button class="btn" style="padding: 6px 12px; font-size: 12px;">
            <AppIcon name="download" :size="15" />
            匯出
          </button>
        </div>
      </template>

      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>標的 Ticker</th>
              <th class="r">股數</th>
              <th class="r">均價 AVG</th>
              <th class="r">現價</th>
              <th class="r">市值</th>
              <th class="r" style="cursor: pointer;" @click="sort = 'pnl'">未實現損益</th>
              <th class="r" style="cursor: pointer;" @click="sort = 'pct'">報酬率</th>
              <th class="r" style="cursor: pointer; min-width: 110px;" @click="sort = 'weight'">占比</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="h in filteredRows" :key="h.id">
              <td>
                <div class="tkr">
                  <div class="tkr-logo" :style="{ background: h.color }">{{ h.id.slice(0, 2) }}</div>
                  <div>
                    <div class="tkr-name">
                      {{ h.name }}
                      <span class="chip" style="font-size: 9.5px; padding: 1px 6px; margin-left: 2px;">{{ h.market }}</span>
                    </div>
                    <div class="tkr-id">{{ h.id }} · {{ h.sector }}</div>
                  </div>
                </div>
              </td>
              <td class="r num">{{ fmtNum(h.shares) }}</td>
              <td class="r num" style="color: var(--text-2);">{{ h.market === 'US' ? '$' : '' }}{{ h.avg.toLocaleString() }}</td>
              <td class="r num" style="font-weight: 600;">
                {{ h.market === 'US' ? '$' : '' }}{{ h.price.toLocaleString() }}
                <span :class="['num', h.day >= 0 ? 'up' : 'down']" style="font-size: 10.5px; display: block;">
                  {{ h.day >= 0 ? '+' : '' }}{{ h.day }}%
                </span>
              </td>
              <td class="r num" style="font-weight: 600;">{{ fmtNum(h.value) }}</td>
              <td :class="['r', 'num', h.pnl >= 0 ? 'up' : 'down']" style="font-weight: 700;">{{ signed(h.pnl) }}</td>
              <td class="r">
                <span :class="['chip', h.pnlPct >= 0 ? 'up' : 'down']">
                  {{ h.pnlPct >= 0 ? '+' : '' }}{{ h.pnlPct.toFixed(1) }}%
                </span>
              </td>
              <td class="r">
                <div style="display: flex; align-items: center; gap: 9px; justify-content: flex-end;">
                  <span class="num" style="font-size: 12px; color: var(--text-2); min-width: 38px;">{{ h.weight.toFixed(1) }}%</span>
                  <div class="bar-mini" style="width: 56px;">
                    <span :style="{ width: h.weight * 2.2 + '%', background: h.color }" />
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </SectionCard>
  </div>
</template>
