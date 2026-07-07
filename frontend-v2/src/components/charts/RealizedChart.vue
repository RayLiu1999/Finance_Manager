<script setup lang="ts">
/**
 * RealizedChart — 已實現損益月度長條圖
 * 移植自 template1 的 buildRealized
 */
import { ref, computed } from 'vue'
import { useEChart, fmtMoney, FONT_NUM } from '@/composables/useEChart'
import { useTheme } from '@/composables/useTheme'
import type { RealizedPoint } from '@/types'

interface Props {
  data: RealizedPoint[]
  height?: number
}

const props = withDefaults(defineProps<Props>(), { height: 264 })

const containerRef = ref<HTMLDivElement | null>(null)
const { theme, accent } = useTheme()
const themeKey = computed(() => `${theme.value}-${accent.value}`)

const buildOption = computed(() => (p: ReturnType<typeof import('@/composables/useEChart')['resolvePalette']>) => ({
  grid: { left: 4, right: 8, top: 14, bottom: 4, containLabel: true },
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
      `<b>${a[0].axisValue}</b><br/>${a[0].value >= 0 ? '+' : ''}${fmtMoney(a[0].value)}`,
  },
  xAxis: {
    type: 'category',
    data: props.data.map((d) => d.month),
    axisLine: { lineStyle: { color: p.border } },
    axisTick: { show: false },
    axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 11 },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
    axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 10, formatter: (v: number) => (v / 1000) + 'k' },
  },
  series: [{
    type: 'bar',
    barWidth: '52%',
    data: props.data.map((d) => ({
      value: d.value,
      itemStyle: { color: d.value >= 0 ? p.up : p.down, borderRadius: [5, 5, 0, 0] },
    })),
  }],
}))

useEChart(containerRef, buildOption, themeKey)
</script>

<template>
  <div ref="containerRef" :style="{ width: '100%', height: `${height}px` }" />
</template>
