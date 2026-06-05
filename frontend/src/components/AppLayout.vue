<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import { computed } from 'vue'

const route = useRoute()
const currentTime = computed(() => {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
})

const navItems = [
  { to: '/',          label: '總覽' },
  { to: '/portfolio', label: '持倉' },
  { to: '/cashflow',  label: '現金流' },
  { to: '/goals',     label: '目標' },
  { to: '/trades',    label: '交易' },
  { to: '/backtest',  label: '回測' },
]

const isActive = (path: string) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}
</script>

<template>
  <div class="shell">
    <!-- TOPBAR -->
    <header class="topbar">
      <RouterLink to="/" class="brand">
        <small>PFM / Neo-Brutalist</small>
        <strong>PFM Daily</strong>
      </RouterLink>
      <nav class="topbar-nav">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          :class="{ active: isActive(item.to) }"
        >
          {{ item.label }}
        </RouterLink>
      </nav>
      <div class="topbar-status">
        <span class="sync-dot" />
        MOCK {{ currentTime }}
      </div>
    </header>

    <!-- PAGE CONTENT -->
    <main>
      <slot />
    </main>

    <!-- FOOTNOTE -->
    <footer class="footnote">
      <span>PFM 個人財務觀測系統 &mdash; Phase 1 | 數據為模擬資料，尚未串接 API</span>
      <span class="mono" style="font-size:0.8rem; opacity:0.6;">v0.1.0-dev</span>
    </footer>
  </div>
</template>

<style scoped>
/* ── TOPBAR ── */
.topbar {
  display: flex;
  align-items: stretch;
  border: var(--border);
  margin-bottom: 24px;
  background: var(--yellow);
  box-shadow: var(--shadow);
}

.brand {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 16px 24px;
  border-right: var(--border);
  min-width: 200px;
  text-decoration: none;
  color: var(--ink);
}

.brand small {
  font-family: "DM Mono", monospace;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  opacity: 0.6;
}

.brand strong {
  font-family: "Bebas Neue", sans-serif;
  font-size: 2rem;
  letter-spacing: 0.06em;
  line-height: 1;
}

.topbar-nav {
  display: flex;
  flex: 1;
}

.topbar-nav a {
  display: flex;
  align-items: center;
  padding: 0 20px;
  border-right: var(--border);
  font-weight: 700;
  font-size: 0.92rem;
  text-decoration: none;
  color: var(--ink);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  background: transparent;
  transition: background 0.1s;
}

.topbar-nav a.active { background: var(--ink); color: var(--yellow); }
.topbar-nav a:hover:not(.active) { background: rgba(10,10,8,0.1); }

.topbar-status {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 20px;
  margin-left: auto;
  font-family: "DM Mono", monospace;
  font-size: 0.8rem;
  border-left: var(--border);
}

.sync-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: var(--green);
  border: 1.5px solid var(--ink);
  display: inline-block;
}

@media (max-width: 760px) {
  .topbar { flex-direction: column; }
  .topbar-nav { flex-wrap: wrap; border-top: var(--border); }
  .topbar-nav a {
    flex: 1 1 auto; min-width: 100px;
    padding: 12px 14px; border-bottom: var(--border);
  }
  .topbar-status { border-left: 0; border-top: var(--border); padding: 12px 20px; }
}
</style>
