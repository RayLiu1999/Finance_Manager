<script setup lang="ts">
/**
 * PnlView — 損益分析頁
 * 移植自 template1 的 PnL 元件
 */
import { computed } from 'vue'
import { usePortfolioStore } from '@/stores/portfolio'
import { fmtNum, signed, fmtMoney } from '@/composables/useEChart'
import KpiCard from '@/components/ui/KpiCard.vue'
import SectionCard from '@/components/ui/SectionCard.vue'
import RealizedChart from '@/components/charts/RealizedChart.vue'
import PnlBarChart from '@/components/charts/PnlBarChart.vue'

const store = usePortfolioStore()

const totalReturn = computed(() => store.unrealized + store.realizedTotal)
const DIVIDENDS = 184_200 // 累積股息（Mock）

const breakdownItems = computed(() => [
  { label: '已實現獲利', en: 'Realized', val: store.realizedTotal, color: 'var(--up)' },
  { label: '未實現損益', en: 'Unrealized', val: store.unrealized, color: 'var(--accent-strong)' },
  { label: '累積股息', en: 'Dividends', val: DIVIDENDS, color: 'oklch(64% 0.13 250)' },
])

const maxBreakdown = computed(() =>
  Math.max(Math.abs(store.realizedTotal), Math.abs(store.unrealized), DIVIDENDS)
)
</script>

<template>
  <div class="view">
    <!-- KPI Row -->
    <div class="grid" style="grid-template-columns: repeat(4, 1fr); margin-bottom: 16px;">
      <KpiCard label="總損益" en="Total P&L" icon="pnl" featured :value="signed(totalReturn).replace('$', '')" :delta="totalReturn / store.totalCost * 100" />
      <KpiCard label="已實現損益" en="Realized" icon="check" :value="signed(store.realizedTotal).replace('$', '')" delta-text="今年累計 YTD" />
      <KpiCard label="未實現損益" en="Unrealized" icon="trend" :value="signed(store.unrealized).replace('$', '')" :delta="store.unrealized / store.totalCost * 100" />
      <KpiCard label="本月股息" en="Dividend" icon="cash" :value="'+' + fmtNum(28400)" delta-text="6 月收到" />
    </div>

    <!-- 已實現損益 + 損益組成 -->
    <div class="grid" style="grid-template-columns: 1.5fr 1fr; margin-bottom: 16px;">
      <SectionCard title="已實現損益" en="Realized P&L" sub="近 6 個月平倉損益">
        <template #action>
          <span :class="['chip', store.realizedTotal >= 0 ? 'up' : 'down']">
            累計 {{ signed(store.realizedTotal) }}
          </span>
        </template>
        <RealizedChart :data="store.realized" :height="264" />
      </SectionCard>

      <SectionCard title="損益組成" en="Breakdown" sub="實現 vs 未實現">
        <div style="display: flex; flex-direction: column; gap: 16px; margin-top: 4px;">
          <div v-for="item in breakdownItems" :key="item.label">
            <div style="display: flex; justify-content: space-between; margin-bottom: 7px;">
              <span style="font-size: 13px; font-weight: 600; white-space: nowrap;">
                {{ item.label }}
                <span class="num" style="color: var(--text-3); font-size: 10.5px;">{{ item.en }}</span>
              </span>
              <span :class="['num', item.val >= 0 ? 'up' : 'down']" style="font-weight: 700; font-size: 13.5px;">
                {{ signed(item.val) }}
              </span>
            </div>
            <div class="bar-mini" style="height: 9px;">
              <span :style="{ width: (Math.abs(item.val) / maxBreakdown * 100) + '%', background: item.color }" />
            </div>
          </div>

          <hr class="divider" style="margin: 4px 0;" />
          <div style="display: flex; justify-content: space-between; align-items: baseline;">
            <span style="font-weight: 700;">總報酬 Total</span>
            <span class="num up" style="font-weight: 800; font-size: 20px;">
              {{ signed(totalReturn + DIVIDENDS) }}
            </span>
          </div>
        </div>
      </SectionCard>
    </div>

    <!-- 個股損益排行 -->
    <SectionCard title="個股損益排行" en="Winners & Losers" sub="未實現損益由高至低">
      <PnlBarChart :holdings="store.holdings" :height="250" />
    </SectionCard>
  </div>
</template>
