/* ============================================================
   app.jsx — shell, routing, theme, tweaks
   ============================================================ */
const { useState, useEffect } = React;

const ACCENTS = {
  amber:   { main: 'oklch(74% 0.15 72)',  strong: 'oklch(68% 0.16 66)',  soft: 'oklch(74% 0.15 72 / 0.14)' },
  blue:    { main: 'oklch(64% 0.14 250)', strong: 'oklch(57% 0.15 252)', soft: 'oklch(64% 0.14 250 / 0.14)' },
  emerald: { main: 'oklch(67% 0.13 160)', strong: 'oklch(60% 0.14 158)', soft: 'oklch(67% 0.13 160 / 0.14)' },
  violet:  { main: 'oklch(63% 0.16 292)', strong: 'oklch(56% 0.17 292)', soft: 'oklch(63% 0.16 292 / 0.14)' },
};

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "layout": "grid",
  "theme": "light",
  "accent": "amber",
  "density": "regular"
}/*EDITMODE-END*/;

function applyTheme(theme, accent, density) {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  const a = ACCENTS[accent] || ACCENTS.amber;
  root.style.setProperty('--accent', a.main);
  root.style.setProperty('--accent-strong', a.strong);
  root.style.setProperty('--accent-soft', a.soft);
  document.body.setAttribute('data-density', density);
}

function AccentPicker({ value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 8, padding: '2px 0 6px' }}>
      {Object.entries(ACCENTS).map(([k, v]) => (
        <button key={k} onClick={() => onChange(k)} title={k}
          style={{
            width: 30, height: 30, borderRadius: 9, cursor: 'pointer',
            background: v.main, border: value === k ? '2px solid var(--text)' : '2px solid var(--border)',
            outline: value === k ? '2px solid var(--surface)' : 'none', outlineOffset: -4,
            boxShadow: value === k ? '0 0 0 2px var(--text)' : 'none',
          }} />
      ))}
    </div>
  );
}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [route, setRoute] = useState(() => localStorage.getItem('fin_route') || 'dash');
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => { applyTheme(t.theme, t.accent, t.density); }, [t.theme, t.accent, t.density]);
  useEffect(() => { localStorage.setItem('fin_route', route); }, [route]);

  const themeKey = `${t.theme}-${t.accent}-${t.density}`;

  const views = {
    dash: <Dashboard themeKey={themeKey} layout={t.layout} />,
    holdings: <Holdings themeKey={themeKey} />,
    pnl: <PnL themeKey={themeKey} />,
    cash: <CashFlow themeKey={themeKey} />,
    backtest: <Backtest themeKey={themeKey} />,
    quotes: <Quotes themeKey={themeKey} />,
  };

  return (
    <div className="app">
      <Sidebar route={route} setRoute={setRoute} open={navOpen} onClose={() => setNavOpen(false)} />
      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} />}
      <div className="main">
        <Topbar route={route} theme={t.theme} setTheme={(v) => setTweak('theme', v)} onMenu={() => setNavOpen(true)} />
        <div className="content">
          {views[route]}
        </div>
      </div>

      <TweaksPanel>
        <TweakSection label="儀表板佈局 · Layout" />
        <TweakRadio label="主控台排列" value={t.layout}
          options={['focus', 'grid', 'compact']}
          onChange={(v) => setTweak('layout', v)} />
        <div style={{ fontSize: 11, color: 'var(--text-3)', margin: '-4px 2px 8px', lineHeight: 1.5 }}>
          focus 焦點趨勢 · grid 均衡網格 · compact 緊湊馬賽克
        </div>

        <TweakSection label="主題與色彩 · Theme" />
        <TweakRadio label="明暗主題" value={t.theme}
          options={['light', 'dark']}
          onChange={(v) => setTweak('theme', v)} />
        <TweakRow label="強調色 Accent">
          <AccentPicker value={t.accent} onChange={(v) => setTweak('accent', v)} />
        </TweakRow>

        <TweakSection label="資訊密度 · Density" />
        <TweakRadio label="間距密度" value={t.density}
          options={['compact', 'regular', 'comfy']}
          onChange={(v) => setTweak('density', v)} />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
