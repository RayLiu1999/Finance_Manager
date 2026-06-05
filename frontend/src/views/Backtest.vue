<script setup lang="ts">
// Phase 2 — Backtest Engine placeholder
</script>

<template>
  <div class="page-header">
    <h1 class="page-title">回測引擎</h1>
    <span class="tag tag-black">Phase 2</span>
  </div>

  <div class="panel">
    <div class="panel-head">
      <h2>功能尚未開放</h2>
      <span class="tag tag-yellow">Coming Soon</span>
    </div>
    <div class="panel-body placeholder-body">
      <div class="placeholder-icon">⚙</div>
      <h3 class="bebas" style="font-size:2.4rem;letter-spacing:0.06em;margin:0 0 12px;">
        回測引擎開發中
      </h3>
      <p>此功能屬於 Phase 2，將支援：</p>
      <ul class="feature-list">
        <li>歷史 K 線數據爬取（TWSE / FinMind）</li>
        <li>自訂策略回測（MA 交叉、RSI、MACD）</li>
        <li>與真實持倉對比分析</li>
        <li>時間加權報酬率 (TWR) 計算</li>
        <li>最大回撤 (MDD) 統計</li>
      </ul>
      <div style="margin-top:24px;display:flex;gap:12px;">
        <span class="btn btn-ghost" style="cursor:not-allowed;opacity:0.5;">開始回測</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.placeholder-body {
  padding: 60px 40px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.placeholder-icon {
  font-size: 4rem;
  margin-bottom: 24px;
  opacity: 0.3;
}
.placeholder-body p {
  font-size: 1.05rem;
  color: #3a3a32;
  margin: 0 0 16px;
}
.feature-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  text-align: left;
}
.feature-list li {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  font-size: 0.95rem;
}
.feature-list li::before {
  content: '→';
  font-family: "DM Mono", monospace;
  font-weight: 700;
  color: var(--ink);
  opacity: 0.4;
}
</style>
