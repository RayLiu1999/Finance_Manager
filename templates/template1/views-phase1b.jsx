/* ============================================================
   views-phase1b.jsx — P&L Analysis · Cash Flow & Goals
   ============================================================ */

// ---------- P&L ANALYSIS ----------
function PnL({ themeKey }) {
  const d = D();
  const realizedYTD = d.realizedTotal;
  const totalReturn = d.unrealized + realizedYTD;
  return (
    <div className="view">
      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 16 }}>
        <KpiCard themeKey={themeKey} featured label="總損益" en="Total P&L" icon={I.pnl}
          value={signed(totalReturn).replace('$', '')} delta={totalReturn / d.totalCost * 100} />
        <KpiCard themeKey={themeKey} label="已實現損益" en="Realized" icon={I.check}
          value={signed(realizedYTD).replace('$', '')} deltaText="今年累計 YTD" />
        <KpiCard themeKey={themeKey} label="未實現損益" en="Unrealized" icon={I.trend}
          value={signed(d.unrealized).replace('$', '')} delta={d.unrealized / d.totalCost * 100} />
        <KpiCard themeKey={themeKey} label="本月股息" en="Dividend" icon={I.cash}
          value={'+' + fmtNum(28400)} deltaText="6 月收到" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.5fr 1fr', marginBottom: 16 }}>
        <SectionCard title="已實現損益" en="Realized P&L" sub="近 6 個月平倉損益"
          right={<span className={'chip ' + (realizedYTD >= 0 ? 'up' : 'down')}>累計 {signed(realizedYTD)}</span>}>
          <EChart themeKey={themeKey} height={264} build={buildRealized(d.realized)} deps={[]} />
        </SectionCard>

        <SectionCard title="損益組成" en="Breakdown" sub="實現 vs 未實現">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 4 }}>
            {[
              { label: '已實現獲利', en: 'Realized', val: realizedYTD, color: 'var(--up)' },
              { label: '未實現損益', en: 'Unrealized', val: d.unrealized, color: 'var(--accent-strong)' },
              { label: '累積股息', en: 'Dividends', val: 184200, color: 'oklch(64% 0.13 250)' },
            ].map(x => {
              const max = Math.max(realizedYTD, d.unrealized, 184200);
              return (
                <div key={x.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>{x.label} <span className="num" style={{ color: 'var(--text-3)', fontSize: 10.5 }}>{x.en}</span></span>
                    <span className={'num ' + (x.val >= 0 ? 'up' : 'down')} style={{ fontWeight: 700, fontSize: 13.5 }}>{signed(x.val)}</span>
                  </div>
                  <div className="bar-mini" style={{ height: 9 }}><span style={{ width: (Math.abs(x.val) / max * 100) + '%', background: x.color }} /></div>
                </div>
              );
            })}
            <div className="divider" style={{ margin: '4px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontWeight: 700 }}>總報酬 Total</span>
              <span className="num up" style={{ fontWeight: 800, fontSize: 20 }}>{signed(totalReturn + 184200)}</span>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="個股損益排行" en="Winners & Losers" sub="未實現損益由高至低">
        <EChart themeKey={themeKey} height={250} build={buildPnlBar(d.holdings)} deps={[]} />
      </SectionCard>
    </div>
  );
}

// ---------- CASH FLOW & GOALS ----------
function CashFlow({ themeKey }) {
  const d = D();
  const inflow = d.cashflow.filter(c => c.type === 'in').reduce((s, c) => s + c.value, 0);
  const outflow = d.cashflow.filter(c => c.type === 'out').reduce((s, c) => s + Math.abs(c.value), 0);
  return (
    <div className="view">
      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 16 }}>
        <KpiCard themeKey={themeKey} featured label="可動用現金" en="Cash" icon={I.wallet} value={fmtNum(d.cash)} deltaText="活存 + 證券交割" />
        <KpiCard themeKey={themeKey} label="本月流入" en="Inflow" icon={I.arrowUp} value={'+' + fmtNum(inflow)} deltaText="薪資 + 股息 + 獲利" />
        <KpiCard themeKey={themeKey} label="本月流出" en="Outflow" icon={I.arrowDown} value={'−' + fmtNum(outflow)} deltaText="支出 + 投入" />
        <KpiCard themeKey={themeKey} label="淨儲蓄率" en="Savings" icon={I.spark} value="44%" cur="" deltaText="流入扣除生活支出" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.5fr 1fr', marginBottom: 16 }}>
        <SectionCard title="現金流瀑布" en="Cash Flow" sub="本月現金水位變化">
          <EChart themeKey={themeKey} height={282} build={buildWaterfall(d.cashflow)} deps={[]} />
        </SectionCard>

        <SectionCard title="財務目標" en="Goals" sub="進度追蹤"
          right={<button className="btn ghost" style={{ fontSize: 12, padding: '5px 9px' }}><Icon d={I.plus} size={14} />新增</button>}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 2 }}>
            {d.goals.map(g => {
              const pct = Math.min(100, g.current / g.target * 100);
              return (
                <div className="goal" key={g.name}>
                  <div className="goal-row">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{g.name}</div>
                      <div className="num" style={{ fontSize: 11, color: 'var(--text-3)' }}>{g.en}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="num" style={{ fontWeight: 700 }}>{pct.toFixed(0)}%</span>
                    </div>
                  </div>
                  <div className="prog"><span style={{ width: pct + '%', background: g.color }} /></div>
                  <div className="goal-row" style={{ fontSize: 11.5, color: 'var(--text-3)' }} >
                    <span className="num">{fmtNum(g.current)}</span>
                    <span className="num">目標 {fmtNum(g.target)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="現金流明細" en="Transactions" sub="本月所有現金進出">
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>項目</th><th>類別</th><th className="r">金額</th><th className="r">累計水位</th></tr></thead>
            <tbody>
              {(() => {
                let cum = 0;
                return d.cashflow.filter(c => c.type !== 'total').map((c, i) => {
                  if (c.type === 'base') cum = c.value; else cum += c.value;
                  const isIn = c.value >= 0;
                  return (
                    <tr key={i}>
                      <td style={{ fontWeight: 600 }}>{c.label} <span className="num" style={{ color: 'var(--text-3)', fontSize: 10.5 }}>{c.en}</span></td>
                      <td><span className={'chip ' + (c.type === 'base' ? '' : isIn ? 'up' : 'down')}>{c.type === 'base' ? '期初' : isIn ? '流入' : '流出'}</span></td>
                      <td className={'r num ' + (c.type === 'base' ? '' : isIn ? 'up' : 'down')} style={{ fontWeight: 600 }}>{c.type === 'base' ? fmtMoney(c.value) : signed(c.value)}</td>
                      <td className="r num" style={{ color: 'var(--text-2)' }}>{fmtMoney(cum)}</td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

Object.assign(window, { PnL, CashFlow });
