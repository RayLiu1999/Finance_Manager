<script setup lang="ts">
/**
 * PnlBarChart — 個股損益發散長條圖
 * 移植自 template1 的 buildPnlBar
 */
import { ref, computed } from 'vue'
import { useEChart, fmtMoney, FONT_NUM } from '@/composables/useEChart'
import { useTheme } from '@/composables/useTheme'
import type { Holding } from '@/types'

interface Props {
  holdings: Holding[]
  height?: number
}

const props = withDefaults(defineProps<Props>(), { height: 230 })

const containerRef = ref<HTMLDivElement | null>(null)
const { theme, accent } = useTheme()
const themeKey = computed(() => `${theme.value}-${accent.value}`)

const buildOption = computed(() => (p: ReturnType<typeof import('@/composables/useEChart')['resolvePalette']>) => {
  const sorted = props.holdings.slice().sort((a, b) => a.pnl - b.pnl)
  return {
    grid: { left: 6, right: 18, top: 8, bottom: 6, containLabel: true },
    tooltip: {
      backgroundColor: p.surface,
      borderColor: p.border,
      borderWidth: 1,
      padding: [9, 13],
      textStyle: { color: p.text, fontFamily: FONT_NUM, fontSize: 12 },
      extraCssText: 'border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.16);',
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (a: { axisValue: string; value: number }[]) =>
        `<b>${a[0].axisValue}</b><br/>未實現 ${a[0].value >= 0 ? '+' : ''}${fmtMoney(a[0].value)}`,
    },
    xAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
      axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 10, formatter: (v: number) => (v / 1000) + 'k' },
    },
    yAxis: {
      type: 'category',
      data: sorted.map((h) => h.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: p.text2, fontSize: 11.5, fontWeight: 600 },
    },
    series: [{
      type: 'bar',
      barWidth: '58%',
      data: sorted.map((h) => ({
        value: Math.round(h.pnl),
        itemStyle: { color: h.pnl >= 0 ? p.up : p.down, borderRadius: 4 },
      })),
    }],
  }
})

useEChart(containerRef, buildOption, themeKey)
</script>

<template>
  <div ref="containerRef" :style="{ width: '100%', height: `${height}px` }" />
</template>
