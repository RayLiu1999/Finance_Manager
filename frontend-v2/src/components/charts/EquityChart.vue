<script setup lang="ts">
/**
 * EquityChart — 回測淨值曲線
 * 移植自 template1 的 buildEquity
 */
import { ref, computed } from 'vue'
import { useEChart, fmtM, FONT_NUM } from '@/composables/useEChart'
import { useTheme } from '@/composables/useTheme'
import type { EquityPoint } from '@/types'

interface Props {
  data: EquityPoint[]
  height?: number
}

const props = withDefaults(defineProps<Props>(), { height: 300 })

const containerRef = ref<HTMLDivElement | null>(null)
const { theme, accent } = useTheme()
const themeKey = computed(() => `${theme.value}-${accent.value}`)

const buildOption = computed(() => (p: ReturnType<typeof import('@/composables/useEChart')['resolvePalette']>) => ({
  grid: { left: 6, right: 14, top: 18, bottom: 6, containLabel: true },
  legend: { show: false },
  tooltip: {
    backgroundColor: p.surface,
    borderColor: p.border,
    borderWidth: 1,
    padding: [9, 13],
    textStyle: { color: p.text, fontFamily: FONT_NUM, fontSize: 12 },
    extraCssText: 'border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.16);',
    trigger: 'axis',
    formatter: (a: { axisValue: string; seriesName: string; value: number }[]) => {
      let s = `<div style="font-weight:700;margin-bottom:4px">第 ${a[0].axisValue} 月</div>`
      a.forEach((x) => {
        s += `<div style="display:flex;justify-content:space-between;gap:16px"><span style="color:${p.text3}">${x.seriesName}</span><b>${fmtM(x.value)}</b></div>`
      })
      return s
    },
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: props.data.map((d) => d.i),
    axisLine: { lineStyle: { color: p.border } },
    axisTick: { show: false },
    axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 10, interval: 11 },
  },
  yAxis: {
    type: 'value',
    scale: true,
    splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
    axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 10, formatter: (v: number) => fmtM(v) },
  },
  series: [
    {
      name: '策略',
      type: 'line',
      data: props.data.map((d) => d.strat),
      smooth: true,
      symbol: 'none',
      lineStyle: { color: p.accentStrong, width: 3 },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: p.withAlpha(p.accent, 0.25) },
            { offset: 1, color: p.withAlpha(p.accent, 0.01) },
          ],
        },
      },
    },
    {
      name: '大盤',
      type: 'line',
      data: props.data.map((d) => d.bench),
      smooth: true,
      symbol: 'none',
      lineStyle: { color: p.text3, width: 1.5, type: 'dashed' },
    },
  ],
}))

useEChart(containerRef, buildOption, themeKey)
</script>

<template>
  <div ref="containerRef" :style="{ width: '100%', height: `${height}px` }" />
</template>
