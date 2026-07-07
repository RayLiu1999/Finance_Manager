<script setup lang="ts">
/**
 * App.vue — 頂層 Shell
 * 整合 Sidebar + Topbar + router-view
 * 管理主題初始化與手機版側欄開關
 */
import { ref, onMounted } from 'vue'
import { useTheme } from '@/composables/useTheme'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'

const { applyTheme } = useTheme()
const navOpen = ref(false)

// 初始化主題（從 localStorage 載入偏好）
onMounted(() => {
  applyTheme()
})
</script>

<template>
  <div class="app">
    <!-- 側邊欄 -->
    <AppSidebar :open="navOpen" @close="navOpen = false" />

    <!-- 手機版遮罩 -->
    <div v-if="navOpen" class="scrim" @click="navOpen = false" />

    <!-- 主要內容區 -->
    <div class="main">
      <AppTopbar @menu="navOpen = true" />
      <div class="content">
        <router-view v-slot="{ Component }">
          <transition name="page" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </div>
  </div>
</template>

<style>
/* 頁面切換動畫 */
.page-enter-active,
.page-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.page-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.page-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
