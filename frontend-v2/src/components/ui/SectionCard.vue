<script setup lang="ts">
/**
 * SectionCard — 區塊卡片容器
 * 移植自 template1 的 SectionCard 元件
 */
interface Props {
  title: string
  en?: string
  sub?: string
}

defineProps<Props>()
</script>

<template>
  <div class="card card-pad">
    <div class="card-head">
      <div>
        <div class="card-title">
          {{ title }}
          <span v-if="en" class="en">{{ en }}</span>
        </div>
        <div v-if="sub" class="card-sub" style="margin-top: 3px;">{{ sub }}</div>
      </div>
      <!-- 右側插槽（過濾器、按鈕等） -->
      <slot name="action" />
    </div>
    <!-- 主體內容 -->
    <slot />
  </div>
</template>
