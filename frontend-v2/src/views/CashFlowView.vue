<script setup lang="ts">
/**
 * CashFlowView — 現金流與目標頁
 * 移植自 template1 的 CashFlow 元件
 */
import { computed, ref } from 'vue'
import { usePortfolioStore } from '@/stores/portfolio'
import { fmtNum, fmtMoney, signed } from '@/composables/useEChart'
import KpiCard from '@/components/ui/KpiCard.vue'
import SectionCard from '@/components/ui/SectionCard.vue'
import WaterfallChart from '@/components/charts/WaterfallChart.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const store = usePortfolioStore()

const inflow = computed(() =>
  store.cashflow.filter((c) => c.type === 'in').reduce((s, c) => s + c.value, 0)
)
const outflow = computed(() =>
  store.cashflow.filter((c) => c.type === 'out').reduce((s, c) => s + Math.abs(c.value), 0)
)

// 現金流明細累計計算
const cashflowWithCumulative = computed(() => {
  let cum = 0
  return store.cashflow
    .filter((c) => c.type !== 'total')
    .map((c) => {
      if (c.type === 'base') cum = c.value
      else cum += c.value
      const isIn = c.value >= 0
      return { ...c, cum, isIn }
    })
})
</script>

<template>
  <div class="view">
    <!-- KPI Row -->
    <div class="grid" style="grid-template-columns: repeat(4, 1fr); margin-bottom: 16px;">
      <KpiCard label="可動用現金" en="Cash" icon="wallet" featured :value="fmtNum(store.cash)" delta-text="活存 + 證券交割" />
      <KpiCard label="本月流入" en="Inflow" icon="arrowUp" :value="'+' + fmtNum(inflow)" delta-text="薪資 + 股息 + 獲利" />
      <KpiCard label="本月流出" en="Outflow" icon="arrowDown" :value="'−' + fmtNum(outflow)" delta-text="支出 + 投入" />
      <KpiCard label="淨儲蓄率" en="Savings" icon="spark" cur="" value="44%" delta-text="流入扣除生活支出" />
    </div>

    <!-- 瀑布圖 + 財務目標 -->
    <div class="grid" style="grid-template-columns: 1.5fr 1fr; margin-bottom: 16px;">
      <SectionCard title="現金流瀑布" en="Cash Flow" sub="本月現金水位變化">
        <WaterfallChart :data="store.cashflow" :height="282" />
      </SectionCard>

      <SectionCard title="財務目標" en="Goals" sub="進度追蹤">
        <template #action>
          <button class="btn ghost" style="font-size: 12px; padding: 5px 9px;">
            <AppIcon name="plus" :size="14" />
            新增
          </button>
        </template>
        <div style="display: flex; flex-direction: column; gap: 20px; margin-top: 2px;">
          <div v-for="g in store.goals" :key="g.name" class="goal">
            <div class="goal-row">
              <div>
                <div style="font-weight: 700; font-size: 13.5px;">{{ g.name }}</div>
                <div class="num" style="font-size: 11px; color: var(--text-3);">{{ g.en }}</div>
              </div>
              <div style="text-align: right;">
                <span class="num" style="font-weight: 700;">
                  {{ Math.min(100, g.current / g.target * 100).toFixed(0) }}%
                </span>
              </div>
            </div>
            <div class="prog">
              <span :style="{ width: Math.min(100, g.current / g.target * 100) + '%', background: g.color }" />
            </div>
            <div class="goal-row" style="font-size: 11.5px; color: var(--text-3);">
              <span class="num">{{ fmtNum(g.current) }}</span>
              <span class="num">目標 {{ fmtNum(g.target) }}</span>
            </div>
          </div>
        </div>
      </SectionCard>
    </div>

    <!-- 現金流明細 -->
    <SectionCard title="現金流明細" en="Transactions" sub="本月所有現金進出">
      <div class="table-wrap">
        <table class="tbl">
          <thead>
            <tr>
              <th>項目</th>
              <th>類別</th>
              <th class="r">金額</th>
              <th class="r">累計水位</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(c, i) in cashflowWithCumulative" :key="i">
              <td style="font-weight: 600;">
                {{ c.label }}
                <span class="num" style="color: var(--text-3); font-size: 10.5px;">{{ c.en }}</span>
              </td>
              <td>
                <span :class="['chip', c.type === 'base' ? '' : c.isIn ? 'up' : 'down']">
                  {{ c.type === 'base' ? '期初' : c.isIn ? '流入' : '流出' }}
                </span>
              </td>
              <td :class="['r', 'num', c.type === 'base' ? '' : c.isIn ? 'up' : 'down']" style="font-weight: 600;">
                {{ c.type === 'base' ? fmtMoney(c.value) : signed(c.value) }}
              </td>
              <td class="r num" style="color: var(--text-2);">{{ fmtMoney(c.cum) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </SectionCard>
  </div>
</template>
