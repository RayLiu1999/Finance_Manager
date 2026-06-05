<script setup lang="ts">
// Brutalist badge for BUY/SELL trade types
defineProps<{
  type: 'BUY' | 'SELL'
}>()
</script>

<template>
  <span class="badge" :class="type === 'BUY' ? 'badge-buy' : 'badge-sell'">
    {{ type === 'BUY' ? '買入' : '賣出' }}
  </span>
</template>

<style scoped>
.badge {
  display: inline-block;
  padding: 4px 10px;
  font-size: 0.74rem;
  font-weight: 900;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  border: 2px solid var(--ink);
}
.badge-buy  { background: var(--green); color: white; }
.badge-sell { background: var(--red);   color: white; }
</style>
