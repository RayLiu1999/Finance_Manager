import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/views/Dashboard.vue'),
    meta: { title: '總覽' },
  },
  {
    path: '/portfolio',
    component: () => import('@/views/Portfolio.vue'),
    meta: { title: '持倉分析' },
  },
  {
    path: '/trades',
    component: () => import('@/views/Trades.vue'),
    meta: { title: '交易紀錄' },
  },
  {
    path: '/cashflow',
    component: () => import('@/views/Cashflow.vue'),
    meta: { title: '現金流' },
  },
  {
    path: '/goals',
    component: () => import('@/views/Goals.vue'),
    meta: { title: '財務目標' },
  },
  {
    path: '/backtest',
    component: () => import('@/views/Backtest.vue'),
    meta: { title: '回測引擎' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach(to => {
  document.title = `PFM — ${to.meta.title ?? ''}`
})

export default router
