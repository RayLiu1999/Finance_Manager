<script setup lang="ts">
/**
 * AppSidebar — 側邊導覽列
 * 移植自 template1 的 Sidebar 元件
 */
import { useRoute } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { IconName } from '@/components/ui/icons'

interface NavItem {
  id: string
  path: string
  label: string
  en: string
  icon: IconName
  badge?: string
  badgeType?: 'dev' | 'plan'
}

interface NavGroup {
  group: string
  items: NavItem[]
}

defineProps<{ open?: boolean }>()
const emit = defineEmits<{ close: [] }>()

const route = useRoute()

const nav: NavGroup[] = [
  {
    group: 'PHASE 1 · 損益追蹤',
    items: [
      { id: 'dashboard', path: '/dashboard', label: '主控台', en: 'Overview', icon: 'dash' },
      { id: 'holdings', path: '/holdings', label: '持股明細', en: 'Holdings', icon: 'holdings' },
      { id: 'pnl', path: '/pnl', label: '損益分析', en: 'P&L', icon: 'pnl' },
      { id: 'cashflow', path: '/cashflow', label: '現金流與目標', en: 'Cash Flow', icon: 'cash' },
    ],
  },
  {
    group: 'PHASE 2 · 回測引擎',
    items: [
      { id: 'backtest', path: '/backtest', label: '策略回測', en: 'Backtest', icon: 'backtest', badge: '開發中', badgeType: 'dev' },
    ],
  },
  {
    group: 'PHASE 3 · 即時報價',
    items: [
      { id: 'quotes', path: '/quotes', label: '即時行情', en: 'Live Quote', icon: 'quote', badge: '規劃中', badgeType: 'plan' },
    ],
  },
]

function isActive(item: NavItem): boolean {
  return route.path === item.path
}

function handleNavClick() {
  emit('close')
}
</script>

<template>
  <aside :class="['sidebar', { open }]">
    <!-- 品牌 Logo -->
    <div class="brand">
      <div class="brand-mark">財</div>
      <div>
        <div class="brand-name">個人財務系統</div>
        <div class="brand-sub">FINANCE OS</div>
      </div>
    </div>

    <!-- 導覽項目 -->
    <nav style="overflow-y: auto; flex: 1; margin: 0 -4px; padding: 0 4px;">
      <div v-for="group in nav" :key="group.group">
        <div class="nav-group-label">{{ group.group }}</div>
        <router-link
          v-for="item in group.items"
          :key="item.id"
          :to="item.path"
          custom
          v-slot="{ navigate }"
        >
          <button
            :class="['nav-item', { active: isActive(item) }]"
            @click="navigate(); handleNavClick()"
          >
            <AppIcon :name="item.icon" :size="18" class="nav-ico" />
            <span>{{ item.label }}</span>
            <span v-if="item.badge" :class="['nav-badge', item.badgeType]">{{ item.badge }}</span>
            <span v-else class="nav-label-en">{{ item.en }}</span>
          </button>
        </router-link>
      </div>
    </nav>

    <!-- 底部使用者資訊 -->
    <div class="sidebar-foot">
      <div class="user-chip">
        <div class="avatar">王</div>
        <div style="min-width: 0;">
          <div style="font-size: 13px; font-weight: 700;">王投資</div>
          <div style="font-size: 11px; color: var(--text-3);">個人帳戶</div>
        </div>
      </div>
    </div>
  </aside>
</template>
