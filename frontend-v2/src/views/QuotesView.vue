<script setup lang="ts">
/**
 * QuotesView — 即時行情頁（Phase 3 規劃中）
 */
import AppIcon from '@/components/ui/AppIcon.vue'
</script>

<template>
  <div class="view">
    <!-- Phase Banner -->
    <div class="phase-banner muted" style="margin-bottom: 22px;">
      <div class="phase-ico">
        <AppIcon name="quote" />
      </div>
      <div>
        <div style="font-weight: 700; font-size: 14px;">Phase 3 · 即時報價</div>
        <div style="font-size: 12.5px; color: var(--text-2); margin-top: 2px;">
          Fugle WebSocket 即時報價 + Polygon.io 美股資料，規劃中
        </div>
      </div>
      <span class="nav-badge plan" style="margin-left: auto; font-size: 11px; padding: 4px 12px;">規劃中</span>
    </div>

    <!-- Coming Soon 狀態 -->
    <div class="soon">
      <span class="soon-badge chip">Phase 3</span>
      <h2>即時行情</h2>
      <p>
        整合 Fugle WebSocket 即時串流、Fugle REST API 與 Polygon.io 美股報價，
        提供接近零延遲的持倉損益更新與盤中提醒功能。
      </p>
      <div class="feature-row">
        <div class="feature-pill"><AppIcon name="activity" /><span>Fugle WebSocket</span></div>
        <div class="feature-pill"><AppIcon name="globe" /><span>Polygon.io 美股</span></div>
        <div class="feature-pill"><AppIcon name="bell" /><span>盤中價格提醒</span></div>
        <div class="feature-pill"><AppIcon name="zap" /><span>即時損益更新</span></div>
      </div>
    </div>
  </div>
</template>
