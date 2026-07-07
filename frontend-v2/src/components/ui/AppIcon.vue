<script setup lang="ts">
/**
 * AppIcon — SVG 路徑圖示元件
 * 移植自 templates/template1/components.jsx 的 Icon 系統
 */
import { computed } from 'vue'
import { ICONS } from './icons'
import type { IconName } from './icons'

// 重新 export 型別供其他元件使用
export type { IconName }

// Props 定義
interface Props {
  name: IconName
  size?: number
}

const props = withDefaults(defineProps<Props>(), {
  size: 18,
})

// 解析多段 M 路徑
const paths = computed(() =>
  ICONS[props.name]
    .split('M')
    .filter(Boolean)
    .map((seg) => 'M' + seg)
)
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    :width="size"
    :height="size"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path v-for="(d, i) in paths" :key="i" :d="d" />
  </svg>
</template>
