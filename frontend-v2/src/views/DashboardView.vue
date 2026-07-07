<script setup lang="ts">
/**
 * DashboardView — 主控台（支援 focus / grid / compact 三種佈局）
 * 移植自 template1 的 Dashboard + 相關卡片
 */
import { computed } from 'vue'
import { usePortfolioStore } from '@/stores/portfolio'
import { useTheme } from '@/composables/useTheme'
import { fmtNum, fmtM, signed } from '@/composables/useEChart'
import KpiCard from '@/components/ui/KpiCard.vue'
import SectionCard from '@/components/ui/SectionCard.vue'
import TrendChart from '@/components/charts/TrendChart.vue'
import DonutChart from '@/components/charts/DonutChart.vue'
import PnlBarChart from '@/components/charts/PnlBarChart.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const store = usePortfolioStore()
const { layout } = useTheme()

// KPI 資料
const trendSeries = computed(() => store.trend.map((t) => t.value))

// 最新趨勢值
const lastTrend = computed(() => store.trend[store.trend.length - 1]?.value ?? 0)
const firstTrend = computed(() => store.trend[0]?.value ?? 0)
const trendGain = computed(() =>
  firstTrend.value > 0
    ? ((lastTrend.value - firstTrend.value) / firstTrend.value) * 100
    : 0
)

// 產業分布顏色
const sectorColors = [
  'var(--accent-strong)',
  'oklch(64% 0.13 250)',
  'oklch(64% 0.15 152)',
  'oklch(60% 0.14 300)',
  'oklch(66% 0.12 190)',
  'var(--text-3)',
]

const totalSectorValue = computed(() =>
  store.sectors.reduce((s, x) => s + x.value, 0)
)

// 交易側邊元數據
const sideMeta = {
  buy: { label: '買進', cls: 'up' },
  sell: { label: '賣出', cls: 'down' },
  div: { label: '股息', cls: 'accent' },
}
</script>

<template>
  <div class="view">
    <!-- KPI Row -->
    <div class="grid" style="grid-template-columns: repeat(4, 1fr); margin-bottom: 16px;">
      <KpiCard
        label="總資產淨值" en="Net Worth" icon="wallet" featured
        :value="fmtNum(store.netWorth)"
        :delta="4.7"
        :spark="trendSeries"
        spark-color="accent"
      />
      <KpiCard
        label="今日損益" en="Today" icon="zap"
        :value="signed(store.dayPnl).replace('$', '')"
        :delta-text="`${(store.dayPnl / store.totalValue * 100).toFixed(2)}% · 今日`"
      />
      <KpiCard
        label="未實現損益" en="Unrealized" icon="trend"
        :value="signed(store.unrealized).replace('$', '')"
        :delta="store.unrealized / store.totalCost * 100"
      />
      <KpiCard
        label="總報酬率" en="ROI" icon="spark" cur=""
        :value="(store.unrealized / store.totalCost * 100).toFixed(1) + '%'"
        delta-text="自持有以來 since inception"
      />
    </div>

    <!-- ── focus 佈局 ── -->
    <template v-if="layout === 'focus'">
      <div class="grid" style="grid-template-columns: 1fr;">
        <!-- 趨勢圖 -->
        <SectionCard title="資產淨值趨勢" en="Net Worth" sub="過去一年 · 投入成本對比">
          <div style="display: flex; align-items: baseline; gap: 12px; margin-bottom: 6px;">
            <div class="num" style="font-size: 26px; font-weight: 700; letter-spacing: -0.03em; white-space: nowrap;">
              NT$ {{ fmtNum(lastTrend) }}
            </div>
            <span :class="['chip', trendGain >= 0 ? 'up' : 'down']">
              <AppIcon :name="trendGain >= 0 ? 'arrowUp' : 'arrowDown'" :size="13" />
              {{ trendGain >= 0 ? '+' : '' }}{{ trendGain.toFixed(1) }}%
            </span>
            <span style="color: var(--text-3); font-size: 12px;">近 12 個月</span>
          </div>
          <TrendChart :data="store.trend" :height="320" />
        </SectionCard>

        <div class="grid" style="grid-template-columns: 1.1fr 1fr 1fr;">
          <SectionCard title="持股配置" en="Allocation" sub="依市值占比">
            <DonutChart :holdings="store.holdings" />
          </SectionCard>
          <SectionCard title="個股未實現損益" en="P&L by Stock" sub="綠獲利 · 紅虧損">
            <PnlBarChart :holdings="store.holdings" :height="252" />
          </SectionCard>
          <!-- 近期交易 -->
          <SectionCard title="近期交易" en="Activity">
            <template #action>
              <button class="btn ghost" style="font-size: 12px; padding: 5px 9px;">全部</button>
            </template>
            <div style="display: flex; flex-direction: column;">
              <div
                v-for="(t, i) in store.txns.slice(0, 4)"
                :key="i"
                :style="{ display: 'flex', alignItems: 'center', gap: '12px', padding: '11px 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none' }"
              >
                <span :class="['chip', sideMeta[t.side].cls]" style="min-width: 46px; justify-content: center;">
                  {{ sideMeta[t.side].label }}
                </span>
                <div style="min-width: 0; flex: 1;">
                  <div style="font-weight: 700; font-size: 13px;">
                    {{ t.name }} <span class="num" style="color: var(--text-3); font-size: 11px;">{{ t.id }}</span>
                  </div>
                  <div class="num" style="font-size: 11px; color: var(--text-3);">{{ t.date }} · {{ t.market }}</div>
                </div>
                <div class="num" style="text-align: right;">
                  <template v-if="t.side === 'div'">
                    <div style="font-weight: 600; color: var(--accent-strong);">+${{ t.amount?.toLocaleString() }}</div>
                  </template>
                  <template v-else>
                    <div style="font-weight: 600; font-size: 13px;">{{ t.shares }} 股</div>
                    <div style="font-size: 11px; color: var(--text-3);">@{{ t.price }}</div>
                  </template>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </template>

    <!-- ── grid 佈局（預設）── -->
    <template v-else-if="layout === 'grid'">
      <div class="grid" style="grid-template-columns: 1.7fr 1fr; margin-bottom: 16px;">
        <SectionCard title="資產淨值趨勢" en="Net Worth" sub="過去一年 · 投入成本對比">
          <div style="display: flex; align-items: baseline; gap: 12px; margin-bottom: 6px;">
            <div class="num" style="font-size: 26px; font-weight: 700; letter-spacing: -0.03em;">
              NT$ {{ fmtNum(lastTrend) }}
            </div>
            <span :class="['chip', trendGain >= 0 ? 'up' : 'down']">
              <AppIcon :name="trendGain >= 0 ? 'arrowUp' : 'arrowDown'" :size="13" />
              {{ trendGain >= 0 ? '+' : '' }}{{ trendGain.toFixed(1) }}%
            </span>
            <span style="color: var(--text-3); font-size: 12px;">近 12 個月</span>
          </div>
          <TrendChart :data="store.trend" :height="280" />
        </SectionCard>
        <SectionCard title="持股配置" en="Allocation" sub="依市值占比">
          <DonutChart :holdings="store.holdings" />
        </SectionCard>
      </div>

      <div class="grid" style="grid-template-columns: 1.1fr 1fr 1fr;">
        <SectionCard title="個股未實現損益" en="P&L by Stock" sub="綠獲利 · 紅虧損">
          <PnlBarChart :holdings="store.holdings" :height="232" />
        </SectionCard>

        <!-- 產業分布 -->
        <SectionCard title="產業別分布" en="Sectors" sub="跨台股 / 美股">
          <div style="display: flex; flex-direction: column; gap: 13px;">
            <div v-for="(s, i) in store.sectors" :key="s.name">
              <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 12.5px;">
                <span style="font-weight: 600;">{{ s.name }}</span>
                <span class="num" style="color: var(--text-2);">{{ (s.value / totalSectorValue * 100).toFixed(1) }}%</span>
              </div>
              <div class="bar-mini" style="height: 8px;">
                <span :style="{ width: (s.value / totalSectorValue * 100) + '%', background: sectorColors[i % sectorColors.length] }" />
              </div>
            </div>
          </div>
        </SectionCard>

        <!-- 近期交易 -->
        <SectionCard title="近期交易" en="Activity">
          <template #action>
            <button class="btn ghost" style="font-size: 12px; padding: 5px 9px;">全部</button>
          </template>
          <div style="display: flex; flex-direction: column;">
            <div
              v-for="(t, i) in store.txns.slice(0, 5)"
              :key="i"
              :style="{ display: 'flex', alignItems: 'center', gap: '12px', padding: '11px 0', borderBottom: i < 4 ? '1px solid var(--border)' : 'none' }"
            >
              <span :class="['chip', sideMeta[t.side].cls]" style="min-width: 46px; justify-content: center;">
                {{ sideMeta[t.side].label }}
              </span>
              <div style="min-width: 0; flex: 1;">
                <div style="font-weight: 700; font-size: 13px;">
                  {{ t.name }} <span class="num" style="color: var(--text-3); font-size: 11px;">{{ t.id }}</span>
                </div>
                <div class="num" style="font-size: 11px; color: var(--text-3);">{{ t.date }} · {{ t.market }}</div>
              </div>
              <div class="num" style="text-align: right;">
                <template v-if="t.side === 'div'">
                  <div style="font-weight: 600; color: var(--accent-strong);">+${{ t.amount?.toLocaleString() }}</div>
                </template>
                <template v-else>
                  <div style="font-weight: 600; font-size: 13px;">{{ t.shares }} 股</div>
                  <div style="font-size: 11px; color: var(--text-3);">@{{ t.price }}</div>
                </template>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>
    </template>

    <!-- ── compact 佈局 ── -->
    <template v-else>
      <div class="grid" style="grid-template-columns: 1.5fr 1fr 1fr; align-items: start;">
        <div style="grid-column: span 2;">
          <SectionCard title="資產淨值趨勢" en="Net Worth" sub="過去一年 · 投入成本對比">
            <TrendChart :data="store.trend" :height="222" />
          </SectionCard>
        </div>
        <SectionCard title="持股配置" en="Allocation" sub="依市值占比">
          <DonutChart :holdings="store.holdings" :height="160" />
        </SectionCard>
        <SectionCard title="個股未實現損益" en="P&L by Stock" sub="綠獲利 · 紅虧損">
          <PnlBarChart :holdings="store.holdings" :height="210" />
        </SectionCard>
        <SectionCard title="產業別分布" en="Sectors" sub="跨台股 / 美股">
          <div style="display: flex; flex-direction: column; gap: 10px;">
            <div v-for="(s, i) in store.sectors" :key="s.name">
              <div style="display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 12px;">
                <span style="font-weight: 600;">{{ s.name }}</span>
                <span class="num" style="color: var(--text-2);">{{ (s.value / totalSectorValue * 100).toFixed(1) }}%</span>
              </div>
              <div class="bar-mini">
                <span :style="{ width: (s.value / totalSectorValue * 100) + '%', background: sectorColors[i % sectorColors.length] }" />
              </div>
            </div>
          </div>
        </SectionCard>
        <SectionCard title="近期交易" en="Activity">
          <template #action>
            <button class="btn ghost" style="font-size: 12px; padding: 5px 9px;">全部</button>
          </template>
          <div style="display: flex; flex-direction: column;">
            <div
              v-for="(t, i) in store.txns.slice(0, 4)"
              :key="i"
              :style="{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none' }"
            >
              <span :class="['chip', sideMeta[t.side].cls]" style="min-width: 42px; justify-content: center; font-size: 11px;">
                {{ sideMeta[t.side].label }}
              </span>
              <div style="min-width: 0; flex: 1;">
                <div style="font-weight: 700; font-size: 12px;">{{ t.name }}</div>
                <div class="num" style="font-size: 10px; color: var(--text-3);">{{ t.date }}</div>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>
    </template>
  </div>
</template>
