<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useTradesStore } from '@/stores/trades'
import TradeBadge from '@/components/ui/TradeBadge.vue'
import type { PlaceTradeRequest } from '@/api/types'

const store = useTradesStore()

onMounted(() => store.fetchTrades())

// Add Trade form
const showForm = ref(false)
const form = ref<PlaceTradeRequest>({
  symbol: '',
  market: 'TW',
  tradeDate: new Date().toISOString().slice(0, 10),
  tradeType: 'BUY',
  quantity: '',
  price: '',
  fee: '',
  tax: '',
  note: '',
})

const feePreview = computed(() => {
  const qty = parseFloat(form.value.quantity) || 0
  const price = parseFloat(form.value.price) || 0
  const gross = qty * price
  const fee = gross * 0.001425
  const tax = form.value.tradeType === 'SELL'
    ? gross * (form.value.market === 'ETF' ? 0.001 : 0.003)
    : 0
  return { gross, fee: Math.ceil(fee), tax: Math.ceil(tax), net: gross + (form.value.tradeType === 'BUY' ? fee : -fee - tax) }
})

function submitTrade() {
  store.placeTrade({
    ...form.value,
    fee: String(feePreview.value.fee),
    tax: String(feePreview.value.tax),
  })
  showForm.value = false
}

const fmt = (n: number) => n.toLocaleString('zh-TW')
const fmtAmt = (s: string) => parseFloat(s).toLocaleString('zh-TW')
</script>

<template>
  <div class="page-header">
    <h1 class="page-title">交易紀錄</h1>
    <div style="display:flex;gap:12px;">
      <button class="btn btn-primary" @click="showForm = !showForm">
        {{ showForm ? '✕ 關閉' : '+ 新增交易' }}
      </button>
    </div>
  </div>

  <!-- FILTER BAR -->
  <div class="filter-bar">
    <div class="filter-block">
      <div class="filter-label">股票代號</div>
      <input
        v-model="store.filterSymbol"
        class="filter-input"
        placeholder="2330..."
      />
    </div>
    <div class="filter-block">
      <div class="filter-label">市場</div>
      <select v-model="store.filterMarket" class="filter-select">
        <option value="">全部</option>
        <option value="TW">台股</option>
        <option value="ETF">ETF</option>
        <option value="US">美股</option>
      </select>
    </div>
    <div class="filter-block">
      <div class="filter-label">類型</div>
      <select v-model="store.filterType" class="filter-select">
        <option value="">全部</option>
        <option value="BUY">買入</option>
        <option value="SELL">賣出</option>
      </select>
    </div>
    <div class="filter-btn-group">
      <button class="btn btn-ghost btn-sm" @click="store.filterSymbol = ''; store.filterMarket = ''; store.filterType = ''">
        清除篩選
      </button>
    </div>
  </div>

  <div class="page-layout">
    <!-- LEFT: Trade Table -->
    <div>
      <!-- Stats Strip -->
      <div class="stats-grid panel" style="margin-bottom:24px;">
        <div class="stat-box">
          <div class="mono" style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.1em;opacity:0.6;">總筆數</div>
          <div class="bebas" style="font-size:2rem;">{{ store.filteredTrades.length }}</div>
        </div>
        <div class="stat-box">
          <div class="mono" style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.1em;opacity:0.6;">買入金額</div>
          <div class="bebas" style="font-size:2rem;">{{ fmt(store.totalBuyAmount) }}</div>
        </div>
        <div class="stat-box">
          <div class="mono" style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.1em;opacity:0.6;">賣出金額</div>
          <div class="bebas" style="font-size:2rem;">{{ fmt(store.totalSellAmount) }}</div>
        </div>
        <div class="stat-box">
          <div class="mono" style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.1em;opacity:0.6;">總手續費</div>
          <div class="bebas" style="font-size:2rem;">{{ fmt(store.totalFee) }}</div>
        </div>
      </div>

      <!-- Table -->
      <div class="panel">
        <div class="panel-head">
          <h2>交易清單</h2>
          <span class="tag tag-black">{{ store.filteredTrades.length }} 筆</span>
        </div>
        <div class="tbl-head trade-cols">
          <span>日期</span>
          <span>股票</span>
          <span>類型</span>
          <span>股數</span>
          <span>成交價</span>
          <span>手續費/稅</span>
          <span>總金額</span>
          <span>操作</span>
        </div>
        <div v-if="store.loading" class="panel-body mono" style="opacity:0.5;">載入中...</div>
        <div
          v-for="t in store.filteredTrades"
          :key="t.id"
          class="tbl-row trade-cols"
        >
          <span class="mono">{{ t.tradeDate }}</span>
          <span>
            <strong>{{ t.symbol }}</strong>
            <span style="font-size:0.72rem;font-family:'DM Mono',monospace;opacity:0.55;margin-left:4px;">{{ t.market }}</span>
          </span>
          <span><TradeBadge :type="t.tradeType" /></span>
          <span class="mono">{{ fmtAmt(t.quantity) }}</span>
          <span class="mono">{{ fmtAmt(t.price) }}</span>
          <span class="mono" style="font-size:0.82rem;opacity:0.75;">
            {{ fmtAmt(t.fee) }} / {{ fmtAmt(t.tax) }}
          </span>
          <span class="mono" style="font-weight:700;">{{ fmtAmt(t.totalAmount) }}</span>
          <span>
            <button class="btn btn-sm btn-ghost" @click="store.deleteTrade(t.id)" style="box-shadow:none;">刪</button>
          </span>
        </div>
        <div v-if="store.filteredTrades.length === 0 && !store.loading" class="panel-body mono" style="opacity:0.45;text-align:center;padding:40px;">
          尚無交易紀錄
        </div>
      </div>
    </div>

    <!-- RIGHT: Add Trade Form -->
    <div v-if="showForm" class="panel" style="align-self:start;">
      <div class="panel-head"><h2>新增交易</h2></div>
      <div class="panel-body">
        <form class="form-grid" @submit.prevent="submitTrade">
          <div class="form-group">
            <label class="form-label">股票代號</label>
            <input v-model="form.symbol" class="form-input" placeholder="2330" required />
          </div>
          <div class="form-group">
            <label class="form-label">市場</label>
            <select v-model="form.market" class="form-select">
              <option value="TW">台股 (TW)</option>
              <option value="ETF">ETF</option>
              <option value="US">美股 (US)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">交易日期</label>
            <input v-model="form.tradeDate" type="date" class="form-input" required />
          </div>
          <div class="form-group">
            <label class="form-label">買賣類型</label>
            <select v-model="form.tradeType" class="form-select">
              <option value="BUY">買入</option>
              <option value="SELL">賣出</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">股數</label>
            <input v-model="form.quantity" type="number" step="1" class="form-input" placeholder="1000" required />
          </div>
          <div class="form-group">
            <label class="form-label">成交價</label>
            <input v-model="form.price" type="number" step="0.01" class="form-input" placeholder="685.00" required />
          </div>
          <div class="form-group full">
            <label class="form-label">備註（選填）</label>
            <input v-model="form.note" class="form-input" placeholder="備註..." />
          </div>

          <!-- Fee Preview -->
          <div class="full fee-preview">
            <div class="fee-line">
              <span>成交金額</span>
              <span class="mono">{{ fmt(feePreview.gross) }}</span>
            </div>
            <div class="fee-line">
              <span>手續費 (0.1425%)</span>
              <span class="mono">{{ fmt(feePreview.fee) }}</span>
            </div>
            <div class="fee-line" v-if="form.tradeType === 'SELL'">
              <span>交易稅 ({{ form.market === 'ETF' ? '0.1%' : '0.3%' }})</span>
              <span class="mono">{{ fmt(feePreview.tax) }}</span>
            </div>
            <div class="fee-line" style="font-weight:900;border-top:2px solid var(--ink);padding-top:8px;margin-top:4px;">
              <span>{{ form.tradeType === 'BUY' ? '實際支出' : '實際收入' }}</span>
              <span class="mono">{{ fmt(feePreview.net) }}</span>
            </div>
          </div>

          <div class="full" style="display:flex;gap:10px;margin-top:8px;">
            <button type="submit" class="btn btn-primary" style="flex:1;">確認送出</button>
            <button type="button" class="btn btn-ghost" @click="showForm = false">取消</button>
          </div>
        </form>
      </div>
    </div>

    <div v-else class="panel" style="align-self:start;">
      <div class="panel-head"><h2>快速操作</h2></div>
      <div class="panel-body" style="display:flex;flex-direction:column;gap:12px;">
        <button class="btn btn-primary" @click="showForm = true">+ 新增買入交易</button>
        <button class="btn btn-yellow" @click="showForm = true; form.tradeType = 'SELL'">+ 新增賣出交易</button>
        <div style="font-size:0.82rem;opacity:0.5;margin-top:8px;" class="mono">
          手續費以 0.1425% 自動計算<br>
          賣出稅：台股 0.3% / ETF 0.1%
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-layout {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 24px;
}

.filter-bar {
  display: flex;
  gap: 0;
  border: var(--border);
  box-shadow: var(--shadow);
  margin-bottom: 24px;
  background: var(--white);
  flex-wrap: wrap;
}

.filter-block {
  flex: 1; min-width: 140px;
  padding: 14px 18px; border-right: var(--border);
}
.filter-block:last-child { border-right: 0; }
.filter-label {
  font-family: "DM Mono", monospace; font-size: 0.7rem;
  text-transform: uppercase; letter-spacing: 0.14em; opacity: 0.6; margin-bottom: 6px;
}
.filter-select, .filter-input {
  width: 100%; border: 2px solid var(--ink); background: var(--paper);
  padding: 6px 8px; font-family: "Inter Tight", sans-serif;
  font-size: 0.88rem; font-weight: 700; cursor: pointer;
}
.filter-btn-group { display: flex; gap: 8px; align-items: flex-end; padding: 14px 18px; }

.trade-cols { grid-template-columns: 110px 1.4fr 0.8fr 0.8fr 1fr 0.9fr 1fr 80px; }

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
}
.stat-box {
  padding: 18px 20px;
  border-right: var(--border);
}
.stat-box:nth-child(even) { border-right: 0; }
.stat-box:nth-child(n+3) { border-top: var(--border); }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.form-grid .full { grid-column: 1 / -1; }

.fee-preview {
  padding: 16px; border: 2px solid var(--ink); background: var(--paper); margin-top: 4px;
}
.fee-line {
  display: flex; justify-content: space-between;
  font-size: 0.88rem; padding: 4px 0; border-bottom: 1px solid rgba(10,10,8,0.15);
}
.fee-line:last-child { border-bottom: 0; }

@media (max-width: 1100px) { .page-layout { grid-template-columns: 1fr; } }
@media (max-width: 760px) {
  .trade-cols { grid-template-columns: 100px 1.4fr 0.8fr; }
  .filter-block { min-width: 50%; }
}
</style>
