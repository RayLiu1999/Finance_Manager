<script setup lang="ts">
defineProps<{
  label: string
  value: string
  sub?: string
  subClass?: string   // 'up' | 'dn' | ''
}>()
</script>

<template>
  <div class="strip-block">
    <div class="strip-label">{{ label }}</div>
    <div class="strip-val">{{ value }}</div>
    <div v-if="sub" class="strip-sub" :class="subClass">{{ sub }}</div>
  </div>
</template>

<style scoped>
.strip-block {
  padding: 20px 24px;
  border-right: var(--border);
}
.strip-block:last-child { border-right: 0; }

.strip-label {
  font-family: "DM Mono", monospace;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  opacity: 0.6;
  margin-bottom: 8px;
}

.strip-val {
  font-family: "Bebas Neue", sans-serif;
  font-size: 2.4rem;
  line-height: 1;
  letter-spacing: 0.04em;
}

.strip-sub {
  font-size: 0.82rem;
  font-weight: 700;
  margin-top: 4px;
}
</style>
