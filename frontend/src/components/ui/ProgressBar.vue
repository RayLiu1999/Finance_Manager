<script setup lang="ts">
const props = defineProps<{
  pct: number           // 0–100
  variant?: 'default' | 'done' | 'alert'
}>()

const fillClass = () => {
  if (props.pct >= 100) return 'done'
  if (props.pct < 20)   return 'alert'
  return ''
}
</script>

<template>
  <div class="progress-track">
    <div
      class="progress-fill"
      :class="variant ?? fillClass()"
      :style="{ width: Math.min(pct, 100) + '%' }"
    />
  </div>
</template>
