/* ============================================================
   components.jsx — icons, sidebar, topbar, KPI cards
   ============================================================ */

// ---------- Icon set (stroke line icons) ----------
const I = {
  dash: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z",
  holdings: "M3 3v18h18M7 14l4-4 3 3 5-6",
  pnl: "M3 3v18h18M7 16l3-3 2 2 4-5 3 2",
  cash: "M2 7h20v10H2zM2 11h20M6 15h2",
  backtest: "M12 2a10 10 0 100 20 10 10 0 000-20zM12 6v6l4 2",
  quote: "M22 12h-4l-3 9L9 3l-3 9H2",
  sun: "M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6L4.2 4.2M19.8 19.8l-1.4-1.4M18.4 5.6l1.4-1.4M4.2 19.8l1.4-1.4",
  moon: "M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z",
  search: "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3",
  bell: "M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0",
  arrowUp: "M12 19V5M5 12l7-7 7 7",
  arrowDown: "M12 5v14M19 12l-7 7-7-7",
  arrowUpRight: "M7 17L17 7M7 7h10v10",
  plus: "M12 5v14M5 12h14",
  target: "M12 12m-9 0a9 9 0 1018 0 9 9 0 10-18 0M12 12m-5 0a5 5 0 1010 0 5 5 0 10-10 0M12 12m-1 0a1 1 0 102 0 1 1 0 10-2 0",
  wallet: "M3 7h18v12H3zM3 7l2-4h14l2 4M16 13h2",
  flame: "M12 2s4 4 4 8a4 4 0 01-8 0c0-1 .5-2 1-2.5C9 9 12 6 12 2z",
  layers: "M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5",
  sliders: "M4 6h16M4 12h16M4 18h16M8 6v0M16 12v0M10 18v0",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  filter: "M3 5h18l-7 8v6l-4-2v-4z",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M18 6L6 18M6 6l12 12",
  zap: "M13 2L3 14h7l-1 8 10-12h-7l1-8z",
  globe: "M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20",
  trend: "M3 17l6-6 4 4 8-8M21 7v5M21 7h-5",
  clock: "M12 2a10 10 0 100 20 10 10 0 000-20zM12 7v5l3 2",
  check: "M20 6L9 17l-5-5",
  spark: "M12 3l2 6 6 .5-4.5 4 1.5 6-5-3.5-5 3.5 1.5-6L4 9.5 10 9z",
};
function Icon({ d, size = 18, className, style }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none"
      stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"
      className={className} style={style}>
      {d.split('M').filter(Boolean).map((seg, i) => <path key={i} d={'M' + seg} />)}
    </svg>
  );
}

// ---------- Sidebar ----------
function Sidebar({ route, setRoute, open, onClose }) {
  const nav = [
    { group: 'PHASE 1 · 損益追蹤', items: [
      { id: 'dash', label: '主控台', en: 'Overview', icon: I.dash },
      { id: 'holdings', label: '持股明細', en: 'Holdings', icon: I.holdings },
      { id: 'pnl', label: '損益分析', en: 'P&L', icon: I.pnl },
      { id: 'cash', label: '現金流與目標', en: 'Cash Flow', icon: I.cash },
    ]},
    { group: 'PHASE 2 · 回測引擎', items: [
      { id: 'backtest', label: '策略回測', en: 'Backtest', icon: I.backtest, badge: '開發中', badgeType: 'dev' },
    ]},
    { group: 'PHASE 3 · 即時報價', items: [
      { id: 'quotes', label: '即時行情', en: 'Live Quote', icon: I.quote, badge: '規劃中', badgeType: 'plan' },
    ]},
  ];
  return (
    <aside className={'sidebar' + (open ? ' open' : '')}>
      <div className="brand">
        <div className="brand-mark">財</div>
        <div>
          <div className="brand-name">個人財務系統</div>
          <div className="brand-sub">FINANCE OS</div>
        </div>
      </div>
      <nav style={{ overflowY: 'auto', flex: 1, margin: '0 -4px', padding: '0 4px' }}>
        {nav.map(g => (
          <div key={g.group}>
            <div className="nav-group-label">{g.group}</div>
            {g.items.map(it => (
              <button key={it.id}
                className={'nav-item' + (route === it.id ? ' active' : '')}
                onClick={() => { setRoute(it.id); onClose && onClose(); }}>
                <Icon d={it.icon} size={18} className="nav-ico" />
                <span>{it.label}</span>
                {it.badge
                  ? <span className={'nav-badge ' + it.badgeType}>{it.badge}</span>
                  : <span className="nav-label-en">{it.en}</span>}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-foot">
        <div className="user-chip">
          <div className="avatar">王</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>王投資</div>
            <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Pro 方案</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

// ---------- Topbar ----------
const PAGE_TITLES = {
  dash: ['主控台', 'Overview'], holdings: ['持股明細', 'Holdings'],
  pnl: ['損益分析', 'Profit & Loss'], cash: ['現金流與目標', 'Cash Flow & Goals'],
  backtest: ['策略回測', 'Backtest Engine'], quotes: ['即時行情', 'Live Quotes'],
};
function Topbar({ route, theme, setTheme, onMenu }) {
  const [zh, en] = PAGE_TITLES[route] || ['', ''];
  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" onClick={onMenu} aria-label="menu">
        <Icon d={I.menu} />
      </button>
      <div className="page-title">{zh}<span className="en">{en}</span></div>
      <div style={{ flex: 1 }} />
      <label className="search">
        <Icon d={I.search} size={16} />
        <input placeholder="搜尋股票、交易…" />
        <span className="kbd">⌘K</span>
      </label>
      <div className="seg" role="group" aria-label="theme">
        <button className={theme === 'light' ? 'on' : ''} onClick={() => setTheme('light')} aria-label="light">
          <Icon d={I.sun} size={16} />
        </button>
        <button className={theme === 'dark' ? 'on' : ''} onClick={() => setTheme('dark')} aria-label="dark">
          <Icon d={I.moon} size={16} />
        </button>
      </div>
      <button className="icon-btn" aria-label="notifications"><Icon d={I.bell} /></button>
      <button className="btn primary"><Icon d={I.plus} size={16} />新增交易</button>
    </header>
  );
}

// ---------- KPI card ----------
function Delta({ value, suffix = '%', arrow = true }) {
  const up = value >= 0;
  return (
    <span className={'delta ' + (up ? 'up' : 'down')}>
      {arrow && <Icon d={up ? I.arrowUp : I.arrowDown} size={13} />}
      {up ? '+' : ''}{value.toFixed(2)}{suffix}
    </span>
  );
}

function KpiCard({ label, en, icon, value, cur = 'NT$', delta, deltaText, spark, sparkColor, themeKey, featured }) {
  return (
    <div className={'kpi' + (featured ? ' featured' : '')}>
      <div className="kpi-top">
        <span className="kpi-label">{label}<span className="en">{en}</span></span>
        <span className="kpi-ico"><Icon d={icon} size={16} /></span>
      </div>
      <div className="kpi-value">{cur && <span className="cur">{cur}</span>}{value}</div>
      <div className="kpi-foot">
        {delta !== undefined && <Delta value={delta} />}
        {deltaText && <span style={{ color: 'var(--text-3)', fontSize: 12 }}>{deltaText}</span>}
      </div>
      {spark && (
        <div className="kpi-spark">
          <EChart themeKey={themeKey} height={38} build={buildSpark(spark, sparkColor)} deps={[]} />
        </div>
      )}
    </div>
  );
}

Object.assign(window, { I, Icon, Sidebar, Topbar, KpiCard, Delta, PAGE_TITLES });
