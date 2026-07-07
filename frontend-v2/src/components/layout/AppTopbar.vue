<script setup lang="ts">
/**
 * AppTopbar — 頂部導覽列
 * 含頁面標題、搜尋、主題切換、強調色選取、新增交易按鈕
 */
import { useRoute } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useTheme, ACCENT_COLORS } from '@/composables/useTheme'
import type { AccentColor } from '@/types'

defineEmits<{ menu: [] }>()

const route = useRoute()
const { theme, accent, layout, applyTheme } = useTheme()

// 頁面標題對應
const PAGE_TITLES: Record<string, [string, string]> = {
  '/dashboard': ['主控台', 'Overview'],
  '/holdings': ['持股明細', 'Holdings'],
  '/pnl': ['損益分析', 'Profit & Loss'],
  '/cashflow': ['現金流與目標', 'Cash Flow & Goals'],
  '/backtest': ['策略回測', 'Backtest Engine'],
  '/quotes': ['即時行情', 'Live Quotes'],
}

const pageTitle = () => PAGE_TITLES[route.path] ?? ['', '']

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
}

function setAccent(color: AccentColor) {
  accent.value = color
}

// 佈局切換（只在 Dashboard 顯示）
const LAYOUTS = [
  { key: 'focus', label: 'Focus' },
  { key: 'grid', label: 'Grid' },
  { key: 'compact', label: 'Compact' },
] as const
</script>

<template>
  <header class="topbar">
    <!-- 手機選單按鈕 -->
    <button class="icon-btn menu-btn" aria-label="開啟選單" @click="$emit('menu')">
      <AppIcon name="menu" />
    </button>

    <!-- 頁面標題 -->
    <div class="page-title">
      {{ pageTitle()[0] }}
      <span class="en">{{ pageTitle()[1] }}</span>
    </div>

    <!-- 彈性空間 -->
    <div style="flex: 1;" />

    <!-- 儀表板佈局切換（僅主控台頁顯示） -->
    <div v-if="route.path === '/dashboard'" class="layout-toggle">
      <button
        v-for="l in LAYOUTS"
        :key="l.key"
        :class="['layout-btn', { active: layout === l.key }]"
        @click="layout = l.key"
      >
        {{ l.label }}
      </button>
    </div>

    <!-- 搜尋 -->
    <label class="search">
      <AppIcon name="search" :size="16" />
      <input placeholder="搜尋股票、交易…" />
      <span class="kbd">⌘K</span>
    </label>

    <!-- 強調色選取器 -->
    <div class="accent-picker" style="align-items: center; gap: 6px;">
      <button
        v-for="(info, key) in ACCENT_COLORS"
        :key="key"
        :class="['accent-dot', { active: accent === key }]"
        :title="info.label"
        :style="{ background: info.color }"
        @click="setAccent(key as AccentColor)"
      />
    </div>

    <!-- 明暗主題切換 -->
    <div class="seg" role="group" aria-label="主題切換">
      <button :class="{ on: theme === 'light' }" aria-label="亮色主題" @click="theme = 'light'">
        <AppIcon name="sun" :size="16" />
      </button>
      <button :class="{ on: theme === 'dark' }" aria-label="暗色主題" @click="theme = 'dark'">
        <AppIcon name="moon" :size="16" />
      </button>
    </div>

    <!-- 通知 -->
    <button class="icon-btn" aria-label="通知">
      <AppIcon name="bell" />
    </button>

    <!-- 新增交易 CTA -->
    <button class="btn primary">
      <AppIcon name="plus" :size="16" />
      新增交易
    </button>
  </header>
</template>
