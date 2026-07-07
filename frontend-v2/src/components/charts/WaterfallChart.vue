<script setup lang="ts">
/**
 * WaterfallChart — 現金流瀑布圖
 * 移植自 template1 的 buildWaterfall
 */
import { ref, computed } from 'vue'
import { useEChart, fmtMoney, FONT_NUM } from '@/composables/useEChart'
import { useTheme } from '@/composables/useTheme'
import type { CashFlowItem } from '@/types'

interface Props {
  data: CashFlowItem[]
  height?: number
}

const props = withDefaults(defineProps<Props>(), { height: 282 })

const containerRef = ref<HTMLDivElement | null>(null)
const { theme, accent } = useTheme()
const themeKey = computed(() => `${theme.value}-${accent.value}`)

const buildOption = computed(() => (p: ReturnType<typeof import('@/composables/useEChart')['resolvePalette']>) => {
  let cum = 0
  const base: (number | string)[] = []
  const inc: (number | string)[] = []
  const dec: (number | string)[] = []
  const tot: (number | string)[] = []

  props.data.forEach((d) => {
    if (d.type === 'base' || d.type === 'total') {
      base.push(0); inc.push('-'); dec.push('-'); tot.push(d.value); cum = d.value
    } else if (d.value >= 0) {
      base.push(cum); inc.push(d.value); dec.push('-'); tot.push('-'); cum += d.value
    } else {
      cum += d.value; base.push(cum); inc.push('-'); dec.push(-d.value); tot.push('-')
    }
  })

  return {
    grid: { left: 6, right: 10, top: 16, bottom: 4, containLabel: true },
    tooltip: {
      backgroundColor: p.surface,
      borderColor: p.border,
      borderWidth: 1,
      padding: [9, 13],
      textStyle: { color: p.text, fontFamily: FONT_NUM, fontSize: 12 },
      extraCssText: 'border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.16);',
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (a: { dataIndex: number }[]) => {
        const d = props.data[a[0].dataIndex]
        return `<b>${d.label}</b><br/>${d.value >= 0 ? '+' : ''}${fmtMoney(d.value)}`
      },
    },
    xAxis: {
      type: 'category',
      data: props.data.map((d) => d.label),
      axisLine: { lineStyle: { color: p.border } },
      axisTick: { show: false },
      axisLabel: { color: p.text3, fontSize: 10.5, interval: 0, fontWeight: 600 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
      axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 10, formatter: (v: number) => (v / 1000) + 'k' },
    },
    series: [
      { name: 'base', type: 'bar', stack: 'w', itemStyle: { color: 'transparent' }, data: base, barWidth: '54%' },
      { name: 'total', type: 'bar', stack: 'w', data: tot, barWidth: '54%', itemStyle: { color: p.accentStrong, borderRadius: [5, 5, 0, 0] } },
      { name: 'in', type: 'bar', stack: 'w', data: inc, barWidth: '54%', itemStyle: { color: p.up, borderRadius: [5, 5, 0, 0] } },
      { name: 'out', type: 'bar', stack: 'w', data: dec, barWidth: '54%', itemStyle: { color: p.down, borderRadius: [5, 5, 0, 0] } },
    ],
  }
})

useEChart(containerRef, buildOption, themeKey)
</script>

<template>
  <div ref="containerRef" :style="{ width: '100%', height: `${height}px` }" />
</template>
