/**
 * useEChart — ECharts 共用 Composable
 * 處理 oklch CSS 變數到 rgb 的轉換（ECharts 不支援 oklch）
 * 管理 ResizeObserver 與圖表生命週期
 */
import { ref, onMounted, onUnmounted, watch } from 'vue'
import type { Ref } from 'vue'

// ── CSS 變數轉 RGB（ECharts 不支援 oklch）───────────────────
const _cvs = document.createElement('canvas')
_cvs.width = _cvs.height = 1
const _ctx = _cvs.getContext('2d', { willReadFrequently: true })!

function toRgb(color: string): { r: number; g: number; b: number } {
  _ctx.fillStyle = '#000'
  _ctx.fillStyle = color
  _ctx.fillRect(0, 0, 1, 1)
  const d = _ctx.getImageData(0, 0, 1, 1).data
  return { r: d[0], g: d[1], b: d[2] }
}

function resolve(color: string): string {
  const { r, g, b } = toRgb(color)
  return `rgb(${r}, ${g}, ${b})`
}

function withAlpha(color: string, alpha: number): string {
  const { r, g, b } = toRgb(color)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// ── 解析目前主題色板 ────────────────────────────────────────
export interface ChartPalette {
  up: string
  down: string
  accent: string
  accentStrong: string
  text: string
  text2: string
  text3: string
  border: string
  surface: string
  inset: string
  grid: string
  withAlpha: (color: string, alpha: number) => string
}

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

export function resolvePalette(): ChartPalette {
  const raw = {
    up: cssVar('--up'),
    down: cssVar('--down'),
    accent: cssVar('--accent'),
    accentStrong: cssVar('--accent-strong'),
    text: cssVar('--text'),
    text2: cssVar('--text-2'),
    text3: cssVar('--text-3'),
    border: cssVar('--border'),
    surface: cssVar('--surface'),
    inset: cssVar('--surface-inset'),
  }
  const resolved: Record<string, string> = {}
  for (const [k, v] of Object.entries(raw)) {
    resolved[k] = resolve(v)
  }
  return {
    ...resolved,
    grid: resolved.border,
    withAlpha: (color: string, alpha: number) => withAlpha(color, alpha),
  } as ChartPalette
}

export const FONT_NUM = "'JetBrains Mono', monospace"

// ── 格式化工具函式 ──────────────────────────────────────────
export const fmtNum = (n: number): string =>
  new Intl.NumberFormat('en-US').format(Math.round(n))

export const fmtMoney = (n: number): string => '$' + fmtNum(n)

export const fmtM = (n: number): string => (n / 1e6).toFixed(2) + 'M'

export const signed = (n: number): string =>
  (n >= 0 ? '+' : '−') + fmtMoney(Math.abs(n))

// ── useEChart Composable ─────────────────────────────────────
type EChartsOption = Parameters<ReturnType<typeof import('echarts')['init']>['setOption']>[0]
type OptionBuilder = (palette: ChartPalette) => EChartsOption

export function useEChart(
  containerRef: Ref<HTMLDivElement | null>,
  buildOption: Ref<OptionBuilder>,
  themeKey: Ref<string>
) {
  let chart: ReturnType<typeof import('echarts')['init']> | null = null
  let ro: ResizeObserver | null = null
  let pump: ReturnType<typeof setInterval> | null = null

  function startPump() {
    if (pump) clearInterval(pump)
    let n = 0
    pump = setInterval(() => {
      chart?.getZr()?.refreshImmediately?.()
      if (++n > 16) { clearInterval(pump!); pump = null }
    }, 110)
  }

  function renderChart() {
    if (!chart) return
    const option = buildOption.value(resolvePalette())
    ;(option as Record<string, unknown>).animation = false
    chart.setOption(option, true)
    chart.resize()
    startPump()
  }

  onMounted(async () => {
    const { init } = await import('echarts')
    if (!containerRef.value) return
    chart = init(containerRef.value, null, { renderer: 'canvas' })
    ro = new ResizeObserver(() => { chart?.resize(); startPump() })
    ro.observe(containerRef.value)
    renderChart()
  })

  onUnmounted(() => {
    ro?.disconnect()
    if (pump) clearInterval(pump)
    chart?.dispose()
    chart = null
  })

  watch(themeKey, () => renderChart())

  return { renderChart }
}
