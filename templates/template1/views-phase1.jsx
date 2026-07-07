/* ============================================================
   views-phase1.jsx — Overview · Holdings · P&L · Cash Flow
   ============================================================ */

const D = () => window.DATA;
const money = (n) => fmtMoney(Math.abs(n));
const signed = (n) => (n >= 0 ? '+' : '−') + fmtMoney(Math.abs(n));

function SectionCard({ title, en, sub, right, children, style, className }) {
  return (
    <div className={'card card-pad ' + (className || '')} style={style}>
      <div className="card-head">
        <div>
          <div className="card-title">{title}{en && <span className="en">{en}</span>}</div>
          {sub && <div className="card-sub" style={{ marginTop: 3 }}>{sub}</div>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function RangeTabs({ value, onChange, opts }) {
  return (
    <div className="pill-tabs">
      {opts.map(o => (
        <button key={o} className={'pill-tab' + (value === o ? ' active' : '')} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  );
}

// ---------- KPI ROW ----------
function KpiRow({ themeKey }) {
  const d = D();
  const trendSeries = d.trend.map(t => t.value);
  return (
    <div className="grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 16 }}>
      <KpiCard themeKey={themeKey} featured label="總資產淨值" en="Net Worth" icon={I.wallet}
        value={fmtNum(d.netWorth)} delta={4.7} spark={trendSeries} sparkColor="accent" />
      <KpiCard themeKey={themeKey} label="今日損益" en="Today" icon={I.zap}
        value={signed(d.dayPnl).replace('$', '')} cur="NT$"
        deltaText={`${(d.dayPnl / d.totalValue * 100).toFixed(2)}% · ${new Date().toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' })}`} />
      <KpiCard themeKey={themeKey} label="未實現損益" en="Unrealized" icon={I.trend}
        value={signed(d.unrealized).replace('$', '')} cur="NT$"
        delta={d.unrealized / d.totalCost * 100} />
      <KpiCard themeKey={themeKey} label="總報酬率" en="ROI" icon={I.spark}
        value={(d.unrealized / d.totalCost * 100).toFixed(1) + '%'} cur=""
        deltaText="自持有以來 since inception" />
    </div>
  );
}

// ---------- Cards used across layouts ----------
function TrendCard({ themeKey, height }) {
  const [range, setRange] = React.useState('1Y');
  const d = D();
  const last = d.trend[d.trend.length - 1].value;
  const first = d.trend[0].value;
  return (
    <SectionCard title="資產淨值趨勢" en="Net Worth"
      sub={`過去一年 · 投入成本對比`}
      right={<RangeTabs value={range} onChange={setRange} opts={['3M', '6M', '1Y']} />}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 6 }}>
        <div className="num" style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>NT$ {fmtNum(last)}</div>
        <span className="chip up"><Icon d={I.arrowUp} size={13} />+{(((last - first) / first) * 100).toFixed(1)}%</span>
        <span style={{ color: 'var(--text-3)', fontSize: 12 }}>近 12 個月</span>
      </div>
      <EChart themeKey={themeKey + range} height={height || 280} build={buildTrend(d.trend, range)} deps={[range]} />
    </SectionCard>
  );
}

function DonutCard({ themeKey, compact }) {
  const d = D();
  const top = d.holdings.slice().sort((a, b) => b.value - a.value);
  return (
    <SectionCard title="持股配置" en="Allocation" sub="依市值占比">
      <div style={{ position: 'relative' }}>
        <EChart themeKey={themeKey} height={compact ? 160 : 188} build={buildDonut(d.holdings)} deps={[]} />
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--text-3)' }}>持股市值</div>
            <div className="num" style={{ fontSize: 18, fontWeight: 700 }}>{fmtM(d.totalValue)}</div>
            <div style={{ fontSize: 10.5, color: 'var(--text-3)' }}>{d.holdings.length} 檔</div>
          </div>
        </div>
      </div>
      <div className="legend" style={{ marginTop: 14 }}>
        {top.slice(0, compact ? 4 : 5).map(h => (
          <div className="legend-item" key={h.id}>
            <span className="legend-dot" style={{ background: h.color }} />
            <span style={{ fontWeight: 600 }}>{h.name}</span>
            <span className="legend-val">{fmtM(h.value)}</span>
            <span className="legend-pct">{h.weight.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

function PnlBarCard({ themeKey, height }) {
  const d = D();
  return (
    <SectionCard title="個股未實現損益" en="P&L by Stock" sub="綠獲利 · 紅虧損">
      <EChart themeKey={themeKey} height={height || 230} build={buildPnlBar(d.holdings)} deps={[]} />
    </SectionCard>
  );
}

function SectorCard({ themeKey }) {
  const d = D();
  const total = d.sectors.reduce((s, x) => s + x.value, 0);
  const colors = ['var(--accent-strong)', 'oklch(64% 0.13 250)', 'oklch(64% 0.15 152)', 'oklch(60% 0.14 300)', 'oklch(66% 0.12 190)', 'var(--text-3)'];
  return (
    <SectionCard title="產業別分布" en="Sectors" sub="跨台股 / 美股">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        {d.sectors.map((s, i) => (
          <div key={s.name}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12.5 }}>
              <span style={{ fontWeight: 600 }}>{s.name}</span>
              <span className="num" style={{ color: 'var(--text-2)' }}>{(s.value / total * 100).toFixed(1)}%</span>
            </div>
            <div className="bar-mini" style={{ height: 8 }}>
              <span style={{ width: (s.value / total * 100) + '%', background: colors[i % colors.length] }} />
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

function TxnCard({ compact }) {
  const d = D();
  const sideMeta = {
    buy: { label: '買進', cls: 'up', sign: '' }, sell: { label: '賣出', cls: 'down', sign: '' },
    div: { label: '股息', cls: 'accent', sign: '' },
  };
  return (
    <SectionCard title="近期交易" en="Activity"
      right={<button className="btn ghost" style={{ fontSize: 12, padding: '5px 9px' }}>全部</button>}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {d.txns.slice(0, compact ? 4 : 5).map((t, i) => {
          const m = sideMeta[t.side];
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: i < (compact ? 3 : 4) ? '1px solid var(--border)' : 'none' }}>
              <span className={'chip ' + m.cls} style={{ minWidth: 46, justifyContent: 'center' }}>{m.label}</span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{t.name} <span className="num" style={{ color: 'var(--text-3)', fontSize: 11 }}>{t.id}</span></div>
                <div style={{ fontSize: 11, color: 'var(--text-3)' }} className="num">{t.date} · {t.market}</div>
              </div>
              <div style={{ textAlign: 'right' }} className="num">
                {t.side === 'div'
                  ? <div style={{ fontWeight: 600, color: 'var(--accent-strong)' }}>+{fmtMoney(t.amount)}</div>
                  : <><div style={{ fontWeight: 600, fontSize: 13 }}>{t.shares} 股</div>
                      <div style={{ fontSize: 11, color: 'var(--text-3)' }}>@{t.price}</div></>}
              </div>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}

// ---------- DASHBOARD (3 layouts) ----------
function Dashboard({ themeKey, layout }) {
  return (
    <div className="view">
      <KpiRow themeKey={themeKey} />
      {layout === 'focus' && (
        <div className="grid" style={{ gridTemplateColumns: '1fr' }}>
          <TrendCard themeKey={themeKey} height={320} />
          <div className="grid" style={{ gridTemplateColumns: '1.1fr 1fr 1fr' }}>
            <DonutCard themeKey={themeKey} />
            <PnlBarCard themeKey={themeKey} height={252} />
            <TxnCard />
          </div>
        </div>
      )}
      {layout === 'grid' && (
        <>
          <div className="grid" style={{ gridTemplateColumns: '1.7fr 1fr', marginBottom: 16 }}>
            <TrendCard themeKey={themeKey} height={280} />
            <DonutCard themeKey={themeKey} />
          </div>
          <div className="grid" style={{ gridTemplateColumns: '1.1fr 1fr 1fr' }}>
            <PnlBarCard themeKey={themeKey} height={232} />
            <SectorCard themeKey={themeKey} />
            <TxnCard />
          </div>
        </>
      )}
      {layout === 'compact' && (
        <div className="grid" style={{ gridTemplateColumns: '1.5fr 1fr 1fr', alignItems: 'start' }}>
          <div style={{ gridColumn: 'span 2' }}><TrendCard themeKey={themeKey} height={222} /></div>
          <DonutCard themeKey={themeKey} compact />
          <PnlBarCard themeKey={themeKey} height={210} />
          <SectorCard themeKey={themeKey} />
          <TxnCard compact />
        </div>
      )}
    </div>
  );
}

// ---------- HOLDINGS ----------
function Holdings({ themeKey }) {
  const d = D();
  const [mkt, setMkt] = React.useState('全部');
  const [sort, setSort] = React.useState('weight');
  let rows = d.holdings.filter(h => mkt === '全部' || (mkt === '台股' ? h.market === 'TW' : h.market === 'US'));
  rows = rows.slice().sort((a, b) => sort === 'weight' ? b.weight - a.weight : sort === 'pnl' ? b.pnl - a.pnl : b.pnlPct - a.pnlPct);
  return (
    <div className="view">
      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 16 }}>
        <KpiCard themeKey={themeKey} label="持股市值" en="Market Value" icon={I.holdings} value={fmtNum(d.totalValue)} delta={d.unrealized / d.totalCost * 100} />
        <KpiCard themeKey={themeKey} label="投入成本" en="Cost Basis" icon={I.wallet} value={fmtNum(d.totalCost)} deltaText={`${d.holdings.length} 檔持股`} />
        <KpiCard themeKey={themeKey} label="未實現損益" en="Unrealized" icon={I.trend} value={signed(d.unrealized).replace('$', '')} delta={d.unrealized / d.totalCost * 100} />
        <KpiCard themeKey={themeKey} label="今日損益" en="Today" icon={I.zap} value={signed(d.dayPnl).replace('$', '')} deltaText={(d.dayPnl / d.totalValue * 100).toFixed(2) + '%'} />
      </div>
      <SectionCard title="持股明細" en="Holdings"
        sub="加權平均成本 (AVG) 計價 · 美股以匯率 32.3 換算台幣"
        right={
          <div style={{ display: 'flex', gap: 10 }}>
            <div className="pill-tabs">{['全部', '台股', '美股'].map(m => <button key={m} className={'pill-tab' + (mkt === m ? ' active' : '')} onClick={() => setMkt(m)} style={{ fontFamily: 'var(--font-ui)' }}>{m}</button>)}</div>
            <button className="btn" style={{ padding: '6px 12px', fontSize: 12 }}><Icon d={I.download} size={15} />匯出</button>
          </div>
        }>
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>標的 Ticker</th>
                <th className="r">股數</th>
                <th className="r">均價 AVG</th>
                <th className="r">現價</th>
                <th className="r">市值</th>
                <th className="r" style={{ cursor: 'pointer' }} onClick={() => setSort('pnl')}>未實現損益</th>
                <th className="r" style={{ cursor: 'pointer' }} onClick={() => setSort('pct')}>報酬率</th>
                <th className="r" style={{ cursor: 'pointer', minWidth: 110 }} onClick={() => setSort('weight')}>占比</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(h => (
                <tr key={h.id}>
                  <td>
                    <div className="tkr">
                      <div className="tkr-logo" style={{ background: h.color }}>{h.market === 'US' ? h.id.slice(0, 2) : h.id.slice(0, 2)}</div>
                      <div>
                        <div className="tkr-name">{h.name} <span className="chip" style={{ fontSize: 9.5, padding: '1px 6px', marginLeft: 2 }}>{h.market}</span></div>
                        <div className="tkr-id">{h.id} · {h.sector}</div>
                      </div>
                    </div>
                  </td>
                  <td className="r num">{fmtNum(h.shares)}</td>
                  <td className="r num" style={{ color: 'var(--text-2)' }}>{h.market === 'US' ? '$' : ''}{h.avg.toLocaleString()}</td>
                  <td className="r num" style={{ fontWeight: 600 }}>
                    {h.market === 'US' ? '$' : ''}{h.price.toLocaleString()}
                    <span className={'num ' + (h.day >= 0 ? 'up' : 'down')} style={{ fontSize: 10.5, display: 'block' }}>{h.day >= 0 ? '+' : ''}{h.day}%</span>
                  </td>
                  <td className="r num" style={{ fontWeight: 600 }}>{fmtNum(h.value)}</td>
                  <td className={'r num ' + (h.pnl >= 0 ? 'up' : 'down')} style={{ fontWeight: 700 }}>{signed(h.pnl)}</td>
                  <td className="r"><span className={'chip ' + (h.pnlPct >= 0 ? 'up' : 'down')}>{h.pnlPct >= 0 ? '+' : ''}{h.pnlPct.toFixed(1)}%</span></td>
                  <td className="r">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, justifyContent: 'flex-end' }}>
                      <span className="num" style={{ fontSize: 12, color: 'var(--text-2)', minWidth: 38 }}>{h.weight.toFixed(1)}%</span>
                      <div className="bar-mini" style={{ width: 56 }}><span style={{ width: h.weight * 2.2 + '%', background: h.color }} /></div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

Object.assign(window, { Dashboard, Holdings, SectionCard, RangeTabs, TrendCard, DonutCard, PnlBarCard, SectorCard, TxnCard, money, signed });
