<script setup lang="ts">
/**
 * DeltaBadge — 漲跌標籤（含方向箭頭）
 * 移植自 template1 的 Delta 元件
 */
import AppIcon from './AppIcon.vue'

interface Props {
  value: number
  suffix?: string
  arrow?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  suffix: '%',
  arrow: true,
})

const isUp = props.value >= 0
</script>

<template>
  <span :class="['delta', isUp ? 'up' : 'down']">
    <AppIcon v-if="arrow" :name="isUp ? 'arrowUp' : 'arrowDown'" :size="13" />
    {{ isUp ? '+' : '' }}{{ value.toFixed(2) }}{{ suffix }}
  </span>
</template>
