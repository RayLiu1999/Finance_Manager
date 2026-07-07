/**
 * useTheme — 主題 / 強調色 / 密度切換 composable
 * 透過 data-* attribute 套用在 <html> 元素，搭配 style.css 的 CSS 變數
 */
import { ref, watch } from 'vue'
import type { ThemeMode, AccentColor, DensityMode, DashboardLayout } from '@/types'

// 強調色定義（供 AccentPicker 使用）
export const ACCENT_COLORS: Record<AccentColor, { label: string; color: string }> = {
  amber: { label: 'Amber', color: 'oklch(74% 0.15 72)' },
  blue: { label: 'Blue', color: 'oklch(64% 0.14 250)' },
  emerald: { label: 'Emerald', color: 'oklch(67% 0.13 160)' },
  violet: { label: 'Violet', color: 'oklch(63% 0.16 292)' },
}

// 從 localStorage 讀取偏好設定
function readPreference<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key)
    return stored !== null ? (JSON.parse(stored) as T) : defaultValue
  } catch {
    return defaultValue
  }
}

// 主題狀態（模組級單例，避免重複建立）
const theme = ref<ThemeMode>(readPreference('fin_theme', 'light'))
const accent = ref<AccentColor>(readPreference('fin_accent', 'amber'))
const density = ref<DensityMode>(readPreference('fin_density', 'regular'))
const layout = ref<DashboardLayout>(readPreference('fin_layout', 'grid'))

// 套用主題到 DOM
function applyTheme() {
  const root = document.documentElement
  root.setAttribute('data-theme', theme.value)
  root.setAttribute('data-accent', accent.value)
  root.setAttribute('data-density', density.value)
}

// 監聽變更並持久化
watch(theme, (val) => {
  localStorage.setItem('fin_theme', JSON.stringify(val))
  applyTheme()
})
watch(accent, (val) => {
  localStorage.setItem('fin_accent', JSON.stringify(val))
  applyTheme()
})
watch(density, (val) => {
  localStorage.setItem('fin_density', JSON.stringify(val))
  applyTheme()
})
watch(layout, (val) => {
  localStorage.setItem('fin_layout', JSON.stringify(val))
})

export function useTheme() {
  return {
    theme,
    accent,
    density,
    layout,
    applyTheme,
    ACCENT_COLORS,
  }
}
