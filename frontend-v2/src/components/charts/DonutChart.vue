<script setup lang="ts">
/**
 * DonutChart — 持股配置環形圖
 * 移植自 template1 的 buildDonut
 */
import { ref, computed } from 'vue'
import { useEChart, fmtMoney, FONT_NUM } from '@/composables/useEChart'
import { useTheme } from '@/composables/useTheme'
import type { Holding } from '@/types'

interface Props {
  holdings: Holding[]
  height?: number
}

const props = withDefaults(defineProps<Props>(), { height: 188 })

const containerRef = ref<HTMLDivElement | null>(null)
const { theme, accent } = useTheme()
const themeKey = computed(() => `${theme.value}-${accent.value}`)

const buildOption = computed(() => (p: ReturnType<typeof import('@/composables/useEChart')['resolvePalette']>) => ({
  tooltip: {
    backgroundColor: p.surface,
    borderColor: p.border,
    borderWidth: 1,
    padding: [9, 13],
    textStyle: { color: p.text, fontFamily: FONT_NUM, fontSize: 12 },
    extraCssText: 'border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.16);',
    trigger: 'item',
    formatter: (x: { data: { name: string }; value: number; percent: number }) =>
      `<b>${x.data.name}</b><br/>${fmtMoney(x.value)} · ${x.percent}%`,
  },
  series: [{
    type: 'pie',
    radius: ['62%', '88%'],
    center: ['50%', '50%'],
    avoidLabelOverlap: false,
    padAngle: 2,
    itemStyle: { borderRadius: 5 },
    label: { show: false },
    labelLine: { show: false },
    data: props.holdings
      .slice()
      .sort((a, b) => b.value - a.value)
      .map((h) => ({
        name: h.name,
        value: Math.round(h.value),
        itemStyle: { color: h.color },
      })),
  }],
}))

useEChart(containerRef, buildOption, themeKey)

// 前 N 名用於圖例顯示
const topHoldings = computed(() =>
  props.holdings.slice().sort((a, b) => b.value - a.value).slice(0, 5)
)

const totalValue = computed(() =>
  props.holdings.reduce((s, h) => s + h.value, 0)
)

function fmtM(n: number) { return (n / 1e6).toFixed(2) + 'M' }
</script>

<template>
  <div>
    <!-- 環形圖 + 中心文字 -->
    <div style="position: relative;">
      <div ref="containerRef" :style="{ width: '100%', height: `${height}px` }" />
      <div style="position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none;">
        <div style="text-align: center;">
          <div style="font-size: 11px; color: var(--text-3);">持股市值</div>
          <div class="num" style="font-size: 18px; font-weight: 700;">{{ fmtM(totalValue) }}</div>
          <div style="font-size: 10.5px; color: var(--text-3);">{{ holdings.length }} 檔</div>
        </div>
      </div>
    </div>

    <!-- 圖例 -->
    <div class="legend" style="margin-top: 14px;">
      <div v-for="h in topHoldings" :key="h.id" class="legend-item">
        <span class="legend-dot" :style="{ background: h.color }" />
        <span style="font-weight: 600;">{{ h.name }}</span>
        <span class="legend-val">{{ fmtM(h.value) }}</span>
        <span class="legend-pct">{{ h.weight.toFixed(1) }}%</span>
      </div>
    </div>
  </div>
</template>
