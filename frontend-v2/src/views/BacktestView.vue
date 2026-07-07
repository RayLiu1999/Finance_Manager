<script setup lang="ts">
/**
 * BacktestView — 策略回測頁
 * Phase 2 功能，含策略展示與回測結果圖
 */
import { usePortfolioStore } from '@/stores/portfolio'
import { fmtM } from '@/composables/useEChart'
import SectionCard from '@/components/ui/SectionCard.vue'
import EquityChart from '@/components/charts/EquityChart.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const store = usePortfolioStore()
const bt = store.backtest
</script>

<template>
  <div class="view">
    <!-- Phase Banner -->
    <div class="phase-banner" style="margin-bottom: 22px;">
      <div class="phase-ico">
        <AppIcon name="backtest" />
      </div>
      <div>
        <div style="font-weight: 700; font-size: 14px;">Phase 2 · 回測引擎</div>
        <div style="font-size: 12.5px; color: var(--text-2); margin-top: 2px;">
          歷史 K 線爬取 + 策略回測框架，目前開發中
        </div>
      </div>
      <span class="nav-badge dev" style="margin-left: auto; font-size: 11px; padding: 4px 12px;">開發中</span>
    </div>

    <!-- 策略資訊 -->
    <div class="grid" style="grid-template-columns: 1fr 1fr 1fr 1fr; margin-bottom: 16px;">
      <div class="kpi">
        <div class="kpi-top">
          <span class="kpi-label">年化報酬 <span class="en">CAGR</span></span>
          <span class="kpi-ico"><AppIcon name="trend" :size="16" /></span>
        </div>
        <div class="kpi-value"><span class="cur"></span>{{ bt.stats.cagr }}%</div>
        <div class="kpi-foot"><span style="color: var(--text-3); font-size: 12px;">{{ bt.period }}</span></div>
      </div>
      <div class="kpi">
        <div class="kpi-top">
          <span class="kpi-label">夏普比率 <span class="en">Sharpe</span></span>
          <span class="kpi-ico"><AppIcon name="spark" :size="16" /></span>
        </div>
        <div class="kpi-value"><span class="cur"></span>{{ bt.stats.sharpe }}</div>
        <div class="kpi-foot"><span style="color: var(--text-3); font-size: 12px;">風險調整後報酬</span></div>
      </div>
      <div class="kpi">
        <div class="kpi-top">
          <span class="kpi-label">最大回撤 <span class="en">Max DD</span></span>
          <span class="kpi-ico"><AppIcon name="arrowDown" :size="16" /></span>
        </div>
        <div class="kpi-value down"><span class="cur"></span>{{ bt.stats.maxdd }}%</div>
        <div class="kpi-foot"><span style="color: var(--text-3); font-size: 12px;">歷史最大虧損幅度</span></div>
      </div>
      <div class="kpi">
        <div class="kpi-top">
          <span class="kpi-label">勝率 <span class="en">Win Rate</span></span>
          <span class="kpi-ico"><AppIcon name="check" :size="16" /></span>
        </div>
        <div class="kpi-value"><span class="cur"></span>{{ bt.stats.winrate }}%</div>
        <div class="kpi-foot"><span style="color: var(--text-3); font-size: 12px;">{{ bt.stats.trades }} 筆交易</span></div>
      </div>
    </div>

    <!-- 淨值曲線 -->
    <SectionCard
      :title="`策略：${bt.strategy}`"
      en="Equity Curve"
      :sub="`回測期間 ${bt.period} · 總報酬 +${bt.stats.profit}%`"
    >
      <EquityChart :data="bt.equity" :height="320" />

      <!-- 圖例 -->
      <div style="display: flex; gap: 24px; margin-top: 12px; font-size: 12.5px;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="width: 24px; height: 3px; background: var(--accent-strong); border-radius: 2px;"></div>
          <span style="font-weight: 600;">策略淨值</span>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="width: 24px; height: 2px; background: var(--text-3); border-radius: 2px; border-top: 1px dashed var(--text-3);"></div>
          <span style="font-weight: 600; color: var(--text-2);">大盤基準</span>
        </div>
      </div>
    </SectionCard>

    <!-- 規劃功能 -->
    <div style="margin-top: 22px;">
      <div style="font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-3); margin-bottom: 12px;">
        即將推出 · Coming Soon
      </div>
      <div class="feature-row" style="justify-content: flex-start;">
        <div class="feature-pill"><AppIcon name="trend" /><span>歷史 K 線爬取</span></div>
        <div class="feature-pill"><AppIcon name="sliders" /><span>策略參數調整</span></div>
        <div class="feature-pill"><AppIcon name="chartBar" /><span>多策略對比</span></div>
        <div class="feature-pill"><AppIcon name="download" /><span>報告匯出</span></div>
      </div>
    </div>
  </div>
</template>
