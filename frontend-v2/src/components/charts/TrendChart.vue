<script setup lang="ts">
/**
 * TrendChart — 資產淨值趨勢圖（面積折線圖）
 * 移植自 template1 的 buildTrend
 */
import { ref, computed } from 'vue'
import { useEChart, fmtM, FONT_NUM } from '@/composables/useEChart'
import { useTheme } from '@/composables/useTheme'
import type { TrendPoint } from '@/types'

interface Props {
  data: TrendPoint[]
  height?: number
}

const props = withDefaults(defineProps<Props>(), { height: 280 })

const containerRef = ref<HTMLDivElement | null>(null)
const range = ref('1Y')
const { theme, accent } = useTheme()
const themeKey = computed(() => `${theme.value}-${accent.value}`)

const buildOption = computed(() => (p: ReturnType<typeof import('@/composables/useEChart')['resolvePalette']>) => {
  const slice = range.value === '6M'
    ? props.data.slice(-6)
    : range.value === '3M'
      ? props.data.slice(-3)
      : props.data

  return {
    grid: { left: 6, right: 14, top: 18, bottom: 6, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: p.surface,
      borderColor: p.border,
      borderWidth: 1,
      padding: [9, 13],
      textStyle: { color: p.text, fontFamily: FONT_NUM, fontSize: 12 },
      extraCssText: 'border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.16);',
      formatter: (a: { axisValue: string; seriesName: string; value: number }[]) => {
        let s = `<div style="font-weight:700;margin-bottom:4px">${a[0].axisValue}</div>`
        a.forEach((x) => {
          s += `<div style="display:flex;justify-content:space-between;gap:18px"><span style="color:${p.text3}">${x.seriesName}</span><b>${fmtM(x.value)}</b></div>`
        })
        return s
      },
      axisPointer: { type: 'line', lineStyle: { color: p.border } },
    },
    xAxis: {
      type: 'category',
      data: slice.map((d) => d.month),
      boundaryGap: false,
      axisLine: { lineStyle: { color: p.border } },
      axisTick: { show: false },
      axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      scale: true,
      splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
      axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 11, formatter: (v: number) => fmtM(v) },
    },
    series: [
      {
        name: '投入成本',
        type: 'line',
        data: slice.map((d) => d.cost),
        smooth: true,
        symbol: 'none',
        lineStyle: { color: p.text3, width: 1.5, type: 'dashed' },
        z: 1,
      },
      {
        name: '資產淨值',
        type: 'line',
        data: slice.map((d) => d.value),
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        showSymbol: false,
        lineStyle: { color: p.accentStrong, width: 3 },
        itemStyle: { color: p.accentStrong, borderColor: p.surface, borderWidth: 2 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: p.withAlpha(p.accent, 0.30) },
              { offset: 1, color: p.withAlpha(p.accent, 0.01) },
            ],
          },
        },
        z: 2,
      },
    ],
  }
})

useEChart(containerRef, buildOption, themeKey)
</script>

<template>
  <div>
    <!-- 時間範圍標籤 -->
    <div style="display: flex; align-items: baseline; gap: 12px; margin-bottom: 6px; flex-wrap: wrap;">
      <slot name="header" />
      <div class="pill-tabs" style="margin-left: auto;">
        <button
          v-for="opt in ['3M', '6M', '1Y']"
          :key="opt"
          :class="['pill-tab', { active: range === opt }]"
          @click="range = opt"
        >
          {{ opt }}
        </button>
      </div>
    </div>
    <div ref="containerRef" :style="{ width: '100%', height: `${height}px` }" />
  </div>
</template>
