<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useCashflowStore } from '@/stores/cashflow'
import type { CreateCashflowRequest, CashflowType } from '@/api/types'

const store = useCashflowStore()

onMounted(() => store.fetchCashflows())

const showForm = ref(false)
const form = ref<CreateCashflowRequest>({
  transactionDate: new Date().toISOString().slice(0, 10),
  type: 'EXPENSE',
  category: '',
  amount: '',
  description: '',
})

function submit() {
  store.createCashflow(form.value)
  showForm.value = false
}

const fmt = (n: number) => n.toLocaleString('zh-TW')

const typeLabel = (t: CashflowType) => ({ INCOME: '收入', EXPENSE: '支出', INVEST: '投資' }[t])
const typeClass = (t: CashflowType) => ({ INCOME: 'txn-income', EXPENSE: 'txn-expense', INVEST: 'txn-invest' }[t])

// Monthly bar mock data
const monthlyData = [
  { month: 'DEC', income: 72, expense: 58 },
  { month: 'JAN', income: 75, expense: 61 },
  { month: 'FEB', income: 68, expense: 53 },
  { month: 'MAR', income: 82, expense: 65 },
  { month: 'APR', income: 78, expense: 60 },
  { month: 'MAY', income: 90, expense: 55, thisMonth: true },
]
const maxBar = 90
</script>

<template>
  <div class="page-header">
    <h1 class="page-title">現金流</h1>
    <button class="btn btn-primary" @click="showForm = !showForm">
      {{ showForm ? '✕ 關閉' : '+ 新增記錄' }}
    </button>
  </div>

  <!-- SUMMARY STRIP -->
  <div class="cf-summary">
    <div class="cf-s-block">
      <div class="strip-label">本月收入</div>
      <div class="strip-val up">{{ fmt(store.monthlyIncome) }}</div>
    </div>
    <div class="cf-s-block">
      <div class="strip-label">本月支出</div>
      <div class="strip-val dn">{{ fmt(store.monthlyExpense) }}</div>
    </div>
    <div class="cf-s-block">
      <div class="strip-label">投資轉出</div>
      <div class="strip-val">{{ fmt(store.monthlyInvest) }}</div>
    </div>
    <div class="cf-s-block">
      <div class="strip-label">淨現金流</div>
      <div class="strip-val" :class="store.netCashflow >= 0 ? 'up' : 'dn'">
        {{ store.netCashflow >= 0 ? '+' : '' }}{{ fmt(store.netCashflow) }}
      </div>
    </div>
  </div>

  <div class="cf-layout">
    <!-- LEFT: Charts + List -->
    <div style="display:flex;flex-direction:column;gap:24px;">
      <!-- Monthly Bar Chart -->
      <div class="panel">
        <div class="panel-head">
          <h2>月度收支</h2>
          <span class="tag tag-black">近 6 個月</span>
        </div>
        <div class="monthly-bar-grid">
          <div v-for="m in monthlyData" :key="m.month" class="month-col">
            <div class="month-bars">
              <div
                class="mbar income"
                :class="{ 'this-month': m.thisMonth }"
                :style="{ height: (m.income / maxBar * 140) + 'px' }"
              />
              <div
                class="mbar expense"
                :style="{ height: (m.expense / maxBar * 140) + 'px' }"
              />
            </div>
            <span class="month-label">{{ m.month }}</span>
          </div>
        </div>
      </div>

      <!-- Category Breakdown -->
      <div class="panel">
        <div class="panel-head"><h2>支出分類</h2></div>
        <div style="padding:16px 20px;display:flex;flex-direction:column;gap:10px;">
          <div
            v-for="cat in store.categoryBreakdown"
            :key="cat.category"
            class="cat-row"
          >
            <span style="font-weight:700;font-size:0.9rem;">{{ cat.category }}</span>
            <div class="bc-track">
              <div
                class="bc-fill"
                style="background:var(--red);"
                :style="{
                  width: store.monthlyExpense
                    ? (cat.amount / store.monthlyExpense * 100) + '%'
                    : '0%'
                }"
              />
            </div>
            <span class="mono" style="font-size:0.82rem;">{{ fmt(cat.amount) }}</span>
          </div>
        </div>
      </div>

      <!-- Transaction List -->
      <div class="panel">
        <div class="panel-head">
          <h2>交易明細</h2>
          <span class="tag tag-yellow">{{ store.cashflows.length }} 筆</span>
        </div>
        <div class="tbl-head txn-cols">
          <span>日期</span>
          <span>說明</span>
          <span>類別</span>
          <span>金額</span>
          <span>類型</span>
        </div>
        <div v-if="store.loading" class="panel-body mono" style="opacity:0.5;">載入中...</div>
        <div
          v-for="c in store.cashflows"
          :key="c.id"
          class="tbl-row txn-cols"
        >
          <span class="mono" style="font-size:0.82rem;">{{ c.transactionDate.slice(5) }}</span>
          <span style="font-weight:700;">{{ c.description || c.category }}</span>
          <span>{{ c.category }}</span>
          <span class="mono" :class="c.type === 'INCOME' ? 'up' : 'dn'">
            {{ c.type === 'INCOME' ? '+' : '-' }}{{ fmt(parseFloat(c.amount)) }}
          </span>
          <span><span class="txn-type" :class="typeClass(c.type)">{{ typeLabel(c.type) }}</span></span>
        </div>
      </div>
    </div>

    <!-- RIGHT: Add Form -->
    <div v-if="showForm" class="panel" style="align-self:start;">
      <div class="panel-head"><h2>新增記錄</h2></div>
      <div class="panel-body">
        <form class="form-grid-cf" @submit.prevent="submit">
          <div class="form-group full">
            <label class="form-label">日期</label>
            <input v-model="form.transactionDate" type="date" class="form-input" required />
          </div>
          <div class="form-group full">
            <label class="form-label">類型</label>
            <select v-model="form.type" class="form-select">
              <option value="INCOME">收入</option>
              <option value="EXPENSE">支出</option>
              <option value="INVEST">投資</option>
            </select>
          </div>
          <div class="form-group full">
            <label class="form-label">類別</label>
            <input v-model="form.category" class="form-input" placeholder="薪資 / 餐飲 / 房租..." required />
          </div>
          <div class="form-group full">
            <label class="form-label">金額</label>
            <input v-model="form.amount" type="number" step="1" class="form-input" placeholder="0" required />
          </div>
          <div class="form-group full">
            <label class="form-label">說明（選填）</label>
            <input v-model="form.description" class="form-input" placeholder="備註..." />
          </div>
          <div class="full" style="display:flex;gap:10px;margin-top:8px;">
            <button type="submit" class="btn btn-primary" style="flex:1;">確認</button>
            <button type="button" class="btn btn-ghost" @click="showForm = false">取消</button>
          </div>
        </form>
      </div>
    </div>

    <div v-else class="panel" style="align-self:start;">
      <div class="panel-head"><h2>本月摘要</h2></div>
      <div class="panel-body" style="display:flex;flex-direction:column;gap:16px;">
        <div>
          <div class="mono" style="font-size:0.72rem;text-transform:uppercase;opacity:0.6;margin-bottom:6px;">儲蓄率</div>
          <div class="bebas" style="font-size:3rem;">
            {{ store.monthlyIncome > 0 ? ((store.netCashflow / store.monthlyIncome) * 100).toFixed(1) : '0.0' }}%
          </div>
        </div>
        <button class="btn btn-primary" @click="showForm = true">+ 新增記錄</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cf-summary {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border: var(--border);
  box-shadow: var(--shadow);
  margin-bottom: 24px;
  background: var(--white);
}
.cf-s-block {
  padding: 24px 28px;
  border-right: var(--border);
}
.cf-s-block:last-child { border-right: 0; }
.strip-label {
  font-family: "DM Mono", monospace; font-size: 0.72rem;
  text-transform: uppercase; letter-spacing: 0.14em; opacity: 0.6; margin-bottom: 8px;
}
.strip-val {
  font-family: "Bebas Neue", sans-serif; font-size: 2.4rem; line-height: 1; letter-spacing: 0.04em;
}

.cf-layout {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 24px;
}

.monthly-bar-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 12px; padding: 20px; align-items: end;
}
.month-col { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.month-bars { display: flex; gap: 4px; align-items: flex-end; height: 140px; }
.mbar { width: 22px; border: 2px solid var(--ink); position: relative; }
.mbar.income { background: var(--green); }
.mbar.expense { background: var(--red); }
.mbar.this-month.income { background: var(--yellow); }
.month-label { font-family: "DM Mono", monospace; font-size: 0.7rem; text-transform: uppercase; opacity: 0.7; }

.cat-row {
  display: grid; grid-template-columns: 120px minmax(0,1fr) 80px;
  align-items: center; gap: 12px;
}
.bc-track { height: 20px; background: rgba(10,10,8,0.08); border: 2px solid var(--ink); overflow: hidden; }
.bc-fill  { height: 100%; }

.txn-cols { grid-template-columns: 90px 1.6fr 1fr 1fr 100px; }
.txn-type {
  display: inline-block; padding: 3px 8px; font-size: 0.72rem;
  font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; border: 2px solid var(--ink);
}
.txn-income  { background: var(--green); color: white; }
.txn-expense { background: var(--red);   color: white; }
.txn-invest  { background: var(--ink);   color: var(--yellow); }

.form-grid-cf { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.form-grid-cf .full { grid-column: 1 / -1; }

@media (max-width: 1100px) { .cf-layout { grid-template-columns: 1fr; } }
@media (max-width: 760px) {
  .cf-summary { grid-template-columns: 1fr 1fr; }
  .monthly-bar-grid { grid-template-columns: repeat(3,1fr); }
}
</style>
