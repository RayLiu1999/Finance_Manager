<script setup lang="ts">
/**
 * KpiCard — KPI 指標卡片
 * 移植自 template1 的 KpiCard 元件，整合 vue-echarts 微型趨勢圖
 */
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import AppIcon from './AppIcon.vue'
import DeltaBadge from './DeltaBadge.vue'
import type { IconName } from './icons'

interface Props {
  label: string
  en?: string
  icon: IconName
  value: string
  cur?: string
  delta?: number
  deltaText?: string
  featured?: boolean
  spark?: number[]
  sparkColor?: 'accent' | 'up' | 'down'
}

const props = withDefaults(defineProps<Props>(), {
  cur: 'NT$',
  featured: false,
  sparkColor: 'accent',
})

// ── 微型趨勢 Sparkline ─────────────────────────────────────
const sparkRef = ref<HTMLDivElement | null>(null)
let sparkChart: ReturnType<typeof import('echarts')['init']> | null = null

function initSpark() {
  if (!sparkRef.value || !props.spark?.length) return
  import('echarts').then(({ init, graphic }) => {
    if (!sparkRef.value) return
    sparkChart = init(sparkRef.value, null, { renderer: 'canvas' })
    renderSpark(graphic)
  })
}

function renderSpark(graphic?: typeof import('echarts')['graphic']) {
  if (!sparkChart || !props.spark?.length || !graphic) return
  const colorMap = {
    up: 'var(--up)',
    down: 'var(--down)',
    accent: 'var(--accent-strong)',
  }
  const colorVar = colorMap[props.sparkColor]
  // 轉換 CSS 變數為 rgb（ECharts 不支援 oklch）
  const cvs = document.createElement('canvas')
  cvs.width = cvs.height = 1
  const ctx = cvs.getContext('2d')!
  ctx.fillStyle = colorVar
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data

  sparkChart.setOption({
    animation: false,
    grid: { left: 0, right: 0, top: 2, bottom: 0 },
    xAxis: { type: 'category', show: false, boundaryGap: false, data: props.spark.map((_, i) => i) },
    yAxis: { type: 'value', show: false, scale: true },
    series: [{
      type: 'line',
      data: props.spark,
      smooth: true,
      symbol: 'none',
      lineStyle: { color: `rgb(${r},${g},${b})`, width: 2 },
      areaStyle: {
        color: new graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: `rgba(${r},${g},${b},0.22)` },
          { offset: 1, color: `rgba(${r},${g},${b},0)` },
        ]),
      },
    }],
  }, true)
}

onMounted(() => { initSpark() })
onUnmounted(() => { sparkChart?.dispose() })

// 當 spark 資料改變時重繪
watch(() => props.spark, () => {
  if (!sparkChart) { initSpark() }
})

const kpiClass = computed(() => ['kpi', { featured: props.featured }])
</script>

<template>
  <div :class="kpiClass">
    <!-- 頂部：標籤 + 圖示 -->
    <div class="kpi-top">
      <span class="kpi-label">
        {{ label }}
        <span v-if="en" class="en">{{ en }}</span>
      </span>
      <span class="kpi-ico">
        <AppIcon :name="icon" :size="16" />
      </span>
    </div>

    <!-- 數值 -->
    <div class="kpi-value">
      <span v-if="cur" class="cur">{{ cur }}</span>
      {{ value }}
    </div>

    <!-- 底部：漲跌 / 補充文字 -->
    <div class="kpi-foot">
      <DeltaBadge v-if="delta !== undefined" :value="delta" />
      <span v-if="deltaText" style="color: var(--text-3); font-size: 12px;">{{ deltaText }}</span>
    </div>

    <!-- 微型趨勢圖 -->
    <div v-if="spark?.length" class="kpi-spark">
      <div ref="sparkRef" style="width: 100%; height: 38px;" />
    </div>
  </div>
</template>
