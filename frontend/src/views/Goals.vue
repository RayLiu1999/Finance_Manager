<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useGoalsStore } from '@/stores/goals'
import ProgressBar from '@/components/ui/ProgressBar.vue'
import type { CreateGoalRequest, GoalStatus } from '@/api/types'

const store = useGoalsStore()

onMounted(() => store.fetchGoals())

const showForm = ref(false)
const form = ref<CreateGoalRequest>({
  name: '',
  targetAmount: '',
  currentAmount: '0',
  targetDate: '',
  note: '',
})

function submit() {
  store.createGoal(form.value)
  showForm.value = false
}

const fmt = (n: number) => n.toLocaleString('zh-TW')
const statusLabel = (s: GoalStatus) => ({ ACTIVE: '進行中', COMPLETED: '已達成', PAUSED: '暫停' }[s])
const statusClass = (s: GoalStatus) => ({
  ACTIVE: 'tag-yellow', COMPLETED: 'tag-green', PAUSED: 'tag-black'
}[s])

const daysLeft = (targetDate: string | null) => {
  if (!targetDate) return null
  const diff = new Date(targetDate).getTime() - Date.now()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}
</script>

<template>
  <div class="page-header">
    <h1 class="page-title">財務目標</h1>
    <button class="btn btn-primary" @click="showForm = !showForm">
      {{ showForm ? '✕ 關閉' : '+ 新增目標' }}
    </button>
  </div>

  <!-- SUMMARY -->
  <div class="goals-summary">
    <div class="gs-block">
      <div class="strip-label">進行中目標</div>
      <div class="strip-val">{{ store.activeCount }}</div>
    </div>
    <div class="gs-block">
      <div class="strip-label">已完成目標</div>
      <div class="strip-val up">{{ store.completedCount }}</div>
    </div>
    <div class="gs-block">
      <div class="strip-label">目標總額</div>
      <div class="strip-val">{{ fmt(store.totalTarget) }}</div>
    </div>
    <div class="gs-block">
      <div class="strip-label">已存入</div>
      <div class="strip-val up">{{ fmt(store.totalCurrent) }}</div>
    </div>
  </div>

  <!-- FILTER TABS -->
  <div class="filter-tabs">
    <button
      v-for="s in (['ALL', 'ACTIVE', 'COMPLETED', 'PAUSED'] as const)"
      :key="s"
      class="btn btn-sm"
      :class="store.filterStatus === s ? 'btn-primary' : 'btn-ghost'"
      @click="store.filterStatus = s"
    >
      {{ s === 'ALL' ? '全部' : statusLabel(s as GoalStatus) }}
    </button>
  </div>

  <div class="goals-layout">
    <!-- GOALS GRID -->
    <div class="goals-grid">
      <div v-if="store.loading" class="mono" style="opacity:0.5;">載入中...</div>

      <div
        v-for="g in store.filteredGoals"
        :key="g.id"
        class="goal-card"
      >
        <div class="goal-card-head">
          <div class="goal-card-title">{{ g.name }}</div>
          <div style="display:flex;gap:8px;align-items:center;margin-top:6px;">
            <span class="tag" :class="statusClass(g.status)">{{ statusLabel(g.status) }}</span>
            <span class="goal-card-sub">
              {{ g.targetDate ? `到期：${g.targetDate}` : '無期限' }}
            </span>
          </div>
        </div>
        <div class="goal-card-body">
          <div class="goal-pct-display">{{ parseFloat(g.progressPct).toFixed(0) }}%</div>
          <div class="goal-amounts">
            <span class="goal-current">NT$ {{ fmt(parseFloat(g.currentAmount)) }}</span>
            <span class="goal-target">/ {{ fmt(parseFloat(g.targetAmount)) }}</span>
          </div>
          <ProgressBar :pct="parseFloat(g.progressPct)" />
          <div class="goal-meta">
            <div class="goal-meta-item">
              <div class="goal-meta-label">尚需存入</div>
              <div class="goal-meta-val">
                {{ fmt(Math.max(0, parseFloat(g.targetAmount) - parseFloat(g.currentAmount))) }}
              </div>
            </div>
            <div class="goal-meta-item" v-if="g.targetDate">
              <div class="goal-meta-label">剩餘天數</div>
              <div class="goal-meta-val" :class="(daysLeft(g.targetDate) ?? 0) < 90 ? 'dn' : ''">
                {{ daysLeft(g.targetDate) !== null ? daysLeft(g.targetDate) + ' 天' : '—' }}
              </div>
            </div>
          </div>
          <div v-if="g.note" style="margin-top:12px;font-size:0.82rem;opacity:0.6;font-style:italic;">
            {{ g.note }}
          </div>
        </div>
      </div>

      <div
        v-if="store.filteredGoals.length === 0 && !store.loading"
        class="panel panel-body mono"
        style="grid-column:1/-1;text-align:center;opacity:0.45;padding:40px;"
      >
        尚無目標
      </div>
    </div>

    <!-- ADD FORM -->
    <div v-if="showForm" class="panel" style="align-self:start;">
      <div class="panel-head"><h2>新增目標</h2></div>
      <div class="panel-body">
        <form style="display:flex;flex-direction:column;gap:14px;" @submit.prevent="submit">
          <div class="form-group">
            <label class="form-label">目標名稱</label>
            <input v-model="form.name" class="form-input" placeholder="緊急備用金" required />
          </div>
          <div class="form-group">
            <label class="form-label">目標金額</label>
            <input v-model="form.targetAmount" type="number" class="form-input" placeholder="300000" required />
          </div>
          <div class="form-group">
            <label class="form-label">已存入</label>
            <input v-model="form.currentAmount" type="number" class="form-input" placeholder="0" />
          </div>
          <div class="form-group">
            <label class="form-label">目標日期（選填）</label>
            <input v-model="form.targetDate" type="date" class="form-input" />
          </div>
          <div class="form-group">
            <label class="form-label">備註（選填）</label>
            <input v-model="form.note" class="form-input" placeholder="備註..." />
          </div>
          <div style="display:flex;gap:10px;">
            <button type="submit" class="btn btn-primary" style="flex:1;">新增</button>
            <button type="button" class="btn btn-ghost" @click="showForm = false">取消</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.goals-summary {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border: var(--border); box-shadow: var(--shadow);
  margin-bottom: 24px; background: var(--white);
}
.gs-block { padding: 22px 26px; border-right: var(--border); }
.gs-block:last-child { border-right: 0; }
.strip-label {
  font-family: "DM Mono", monospace; font-size: 0.72rem;
  text-transform: uppercase; letter-spacing: 0.14em; opacity: 0.6; margin-bottom: 8px;
}
.strip-val { font-family: "Bebas Neue", sans-serif; font-size: 2.4rem; line-height: 1; }

.filter-tabs { display: flex; gap: 8px; margin-bottom: 24px; }

.goals-layout {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 24px;
}

.goals-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
  align-content: start;
}

.goal-card {
  border: var(--border); box-shadow: var(--shadow);
  background: var(--white); display: flex; flex-direction: column;
}
.goal-card-head { padding: 20px 24px 16px; border-bottom: var(--border); background: var(--paper); }
.goal-card-title { font-family: "Bebas Neue", sans-serif; font-size: 2rem; letter-spacing: 0.04em; line-height: 1; margin-bottom: 4px; }
.goal-card-sub { font-family: "DM Mono", monospace; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.65; }
.goal-card-body { padding: 24px; flex: 1; }

.goal-pct-display {
  font-family: "Bebas Neue", sans-serif;
  font-size: clamp(4rem, 8vw, 6rem); line-height: 0.9; letter-spacing: 0.02em; margin-bottom: 16px;
}

.goal-amounts { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px; }
.goal-current { font-size: 1.1rem; font-weight: 900; }
.goal-target  { font-family: "DM Mono", monospace; font-size: 0.88rem; opacity: 0.65; }

.goal-meta {
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px;
  padding-top: 14px; border-top: 2px solid rgba(10,10,8,0.15); margin-top: 14px;
}
.goal-meta-label {
  font-family: "DM Mono", monospace; font-size: 0.68rem;
  text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.6; margin-bottom: 4px;
}
.goal-meta-val { font-weight: 900; font-size: 0.95rem; }

@media (max-width: 1100px) { .goals-layout { grid-template-columns: 1fr; } }
@media (max-width: 760px)  { .goals-grid { grid-template-columns: 1fr; } }
</style>
