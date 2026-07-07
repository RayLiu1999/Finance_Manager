import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/dashboard',
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue'),
      meta: { title: '主控台', en: 'Overview' },
    },
    {
      path: '/holdings',
      name: 'holdings',
      component: () => import('@/views/HoldingsView.vue'),
      meta: { title: '持股明細', en: 'Holdings' },
    },
    {
      path: '/pnl',
      name: 'pnl',
      component: () => import('@/views/PnlView.vue'),
      meta: { title: '損益分析', en: 'Profit & Loss' },
    },
    {
      path: '/cashflow',
      name: 'cashflow',
      component: () => import('@/views/CashFlowView.vue'),
      meta: { title: '現金流與目標', en: 'Cash Flow & Goals' },
    },
    {
      path: '/backtest',
      name: 'backtest',
      component: () => import('@/views/BacktestView.vue'),
      meta: { title: '策略回測', en: 'Backtest Engine' },
    },
    {
      path: '/quotes',
      name: 'quotes',
      component: () => import('@/views/QuotesView.vue'),
      meta: { title: '即時行情', en: 'Live Quotes' },
    },
  ],
})

export default router
