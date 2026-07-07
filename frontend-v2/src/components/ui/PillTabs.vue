<script setup lang="ts">
/**
 * PillTabs — 膠囊標籤選擇器
 */
interface Props {
  options: string[]
  modelValue: string
}

const props = defineProps<Props>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<template>
  <div class="pill-tabs">
    <button
      v-for="opt in options"
      :key="opt"
      :class="['pill-tab', { active: modelValue === opt }]"
      @click="emit('update:modelValue', opt)"
    >
      {{ opt }}
    </button>
  </div>
</template>
