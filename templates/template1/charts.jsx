/* ============================================================
   charts.jsx — ECharts React wrappers (theme-aware)
   ============================================================ */
const { useRef, useEffect } = React;

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
// ECharts can't parse oklch() — convert any CSS color to rgb via canvas
const _cvs = document.createElement('canvas'); _cvs.width = _cvs.height = 1;
const _ctx = _cvs.getContext('2d', { willReadFrequently: true });
function toRgb(c) {
  _ctx.fillStyle = '#000';
  _ctx.fillStyle = c;
  _ctx.fillRect(0, 0, 1, 1);
  const d = _ctx.getImageData(0, 0, 1, 1).data;
  return { r: d[0], g: d[1], b: d[2] };
}
function resolve(c) { const { r, g, b } = toRgb(c); return `rgb(${r}, ${g}, ${b})`; }
function withAlpha(c, a) { const { r, g, b } = toRgb(c); return `rgba(${r}, ${g}, ${b}, ${a})`; }
// resolve theme palette fresh each render (all values converted to rgb for ECharts)
function palette() {
  const p = {
    up: cssVar('--up'), down: cssVar('--down'),
    accent: cssVar('--accent'), accentStrong: cssVar('--accent-strong'),
    text: cssVar('--text'), text2: cssVar('--text-2'), text3: cssVar('--text-3'),
    border: cssVar('--border'), surface: cssVar('--surface'),
    inset: cssVar('--surface-inset'),
  };
  Object.keys(p).forEach(k => { p[k] = resolve(p[k]); });
  p.grid = p.border;
  return p;
}
const fmtNum = (n) => new Intl.NumberFormat('en-US').format(Math.round(n));
const fmtMoney = (n) => '$' + fmtNum(n);
const fmtM = (n) => (n / 1e6).toFixed(2) + 'M';

const FONT_NUM = "'JetBrains Mono', monospace";

function EChart({ build, deps = [], themeKey, height = 260, style }) {
  const ref = useRef(null);
  const chart = useRef(null);
  const pump = useRef(null);
  // Repaint repeatedly for a short window using setInterval (NOT throttled like rAF,
  // unlike zrender's own scheduler). This survives late ResizeObserver fires that
  // would otherwise clear the canvas and leave it blank in the throttled preview.
  const startPump = () => {
    if (pump.current) clearInterval(pump.current);
    const refresh = () => {
      if (!chart.current) return;
      const zr = chart.current.getZr();
      if (zr && zr.refreshImmediately) zr.refreshImmediately();
    };
    refresh();
    let n = 0;
    pump.current = setInterval(() => { refresh(); if (++n > 16) { clearInterval(pump.current); pump.current = null; } }, 110);
  };
  useEffect(() => {
    if (!ref.current) return;
    chart.current = echarts.init(ref.current, null, { renderer: 'canvas' });
    const ro = new ResizeObserver(() => {
      if (!chart.current) return;
      chart.current.resize();
      startPump();
    });
    ro.observe(ref.current);
    return () => { ro.disconnect(); if (pump.current) clearInterval(pump.current); chart.current && chart.current.dispose(); };
  }, []);
  useEffect(() => {
    if (!chart.current) return;
    const opt = build(palette());
    opt.animation = false;
    chart.current.setOption(opt, true);
    chart.current.resize();
    startPump();
  }, [themeKey, ...deps]);
  return <div ref={ref} style={{ width: '100%', height, ...style }} />;
}

const tooltipBase = (p) => ({
  backgroundColor: p.surface,
  borderColor: p.border,
  borderWidth: 1,
  padding: [9, 13],
  textStyle: { color: p.text, fontFamily: FONT_NUM, fontSize: 12 },
  extraCssText: 'border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.16);',
});

// ---------- Net worth trend (area line) ----------
function buildTrend(data, range) {
  return (p) => {
    const slice = range === '6M' ? data.slice(-6) : range === '3M' ? data.slice(-3) : data;
    return {
      grid: { left: 6, right: 14, top: 18, bottom: 6, containLabel: true },
      tooltip: {
        trigger: 'axis', ...tooltipBase(p),
        formatter: (a) => {
          let s = `<div style="font-weight:700;margin-bottom:4px">${a[0].axisValue}</div>`;
          a.forEach(x => s += `<div style="display:flex;justify-content:space-between;gap:18px"><span style="color:${p.text3}">${x.seriesName}</span><b>${fmtM(x.value)}</b></div>`);
          return s;
        },
        axisPointer: { type: 'line', lineStyle: { color: p.border } },
      },
      xAxis: {
        type: 'category', data: slice.map(d => d.month), boundaryGap: false,
        axisLine: { lineStyle: { color: p.border } },
        axisTick: { show: false },
        axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 11 },
      },
      yAxis: {
        type: 'value', scale: true,
        splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
        axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 11, formatter: (v) => fmtM(v) },
      },
      series: [
        {
          name: '投入成本', type: 'line', data: slice.map(d => d.cost), smooth: true,
          symbol: 'none', lineStyle: { color: p.text3, width: 1.5, type: 'dashed' }, z: 1,
        },
        {
          name: '資產淨值', type: 'line', data: slice.map(d => d.value), smooth: true,
          symbol: 'circle', symbolSize: 7, showSymbol: false,
          lineStyle: { color: p.accentStrong, width: 3 },
          itemStyle: { color: p.accentStrong, borderColor: p.surface, borderWidth: 2 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: withAlpha(p.accent, 0.30) },
              { offset: 1, color: withAlpha(p.accent, 0.01) },
            ]),
          }, z: 2,
        },
      ],
    };
  };
}

// ---------- Holdings donut ----------
function buildDonut(holdings) {
  return (p) => ({
    tooltip: {
      ...tooltipBase(p), trigger: 'item',
      formatter: (x) => `<b>${x.data.name}</b><br/>${fmtMoney(x.value)} · ${x.percent}%`,
    },
    series: [{
      type: 'pie', radius: ['62%', '88%'], center: ['50%', '50%'],
      avoidLabelOverlap: false, padAngle: 2, itemStyle: { borderRadius: 5 },
      label: { show: false }, labelLine: { show: false },
      data: holdings.slice().sort((a, b) => b.value - a.value).map(h => ({
        name: `${h.name}`, value: Math.round(h.value), itemStyle: { color: h.color },
      })),
    }],
  });
}

// ---------- Per-stock P&L bar (diverging) ----------
function buildPnlBar(holdings) {
  return (p) => {
    const sorted = holdings.slice().sort((a, b) => a.pnl - b.pnl);
    return {
      grid: { left: 6, right: 18, top: 8, bottom: 6, containLabel: true },
      tooltip: {
        ...tooltipBase(p), trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: (a) => `<b>${a[0].axisValue}</b><br/>未實現 ${a[0].value >= 0 ? '+' : ''}${fmtMoney(a[0].value)}`,
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
        axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 10, formatter: (v) => (v / 1000) + 'k' },
      },
      yAxis: {
        type: 'category', data: sorted.map(h => h.name),
        axisLine: { show: false }, axisTick: { show: false },
        axisLabel: { color: p.text2, fontSize: 11.5, fontWeight: 600 },
      },
      series: [{
        type: 'bar', data: sorted.map(h => ({ value: Math.round(h.pnl), itemStyle: { color: h.pnl >= 0 ? p.up : p.down, borderRadius: 4 } })),
        barWidth: '58%',
      }],
    };
  };
}

// ---------- Realized P&L monthly bar ----------
function buildRealized(data) {
  return (p) => ({
    grid: { left: 4, right: 8, top: 14, bottom: 4, containLabel: true },
    tooltip: { ...tooltipBase(p), trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (a) => `<b>${a[0].axisValue}</b><br/>${a[0].value >= 0 ? '+' : ''}${fmtMoney(a[0].value)}` },
    xAxis: { type: 'category', data: data.map(d => d.month),
      axisLine: { lineStyle: { color: p.border } }, axisTick: { show: false },
      axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 11 } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
      axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 10, formatter: (v) => (v / 1000) + 'k' } },
    series: [{ type: 'bar', barWidth: '52%',
      data: data.map(d => ({ value: d.value, itemStyle: { color: d.value >= 0 ? p.up : p.down, borderRadius: [5, 5, 0, 0] } })) }],
  });
}

// ---------- Cash flow waterfall ----------
function buildWaterfall(data) {
  return (p) => {
    let cum = 0; const base = []; const inc = []; const dec = []; const tot = [];
    data.forEach(d => {
      if (d.type === 'base' || d.type === 'total') {
        base.push(0); inc.push('-'); dec.push('-'); tot.push(d.value); cum = d.value;
      } else if (d.value >= 0) {
        base.push(cum); inc.push(d.value); dec.push('-'); tot.push('-'); cum += d.value;
      } else {
        cum += d.value; base.push(cum); inc.push('-'); dec.push(-d.value); tot.push('-');
      }
    });
    return {
      grid: { left: 6, right: 10, top: 16, bottom: 4, containLabel: true },
      tooltip: { ...tooltipBase(p), trigger: 'axis', axisPointer: { type: 'shadow' },
        formatter: (a) => { const d = data[a[0].dataIndex]; return `<b>${d.label}</b><br/>${d.value >= 0 ? '+' : ''}${fmtMoney(d.value)}`; } },
      xAxis: { type: 'category', data: data.map(d => d.label),
        axisLine: { lineStyle: { color: p.border } }, axisTick: { show: false },
        axisLabel: { color: p.text3, fontSize: 10.5, interval: 0, fontWeight: 600 } },
      yAxis: { type: 'value', splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
        axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 10, formatter: (v) => (v / 1000) + 'k' } },
      series: [
        { name: 'base', type: 'bar', stack: 'w', itemStyle: { color: 'transparent' }, data: base, barWidth: '54%' },
        { name: 'total', type: 'bar', stack: 'w', data: tot, barWidth: '54%',
          itemStyle: { color: p.accentStrong, borderRadius: [5, 5, 0, 0] } },
        { name: 'in', type: 'bar', stack: 'w', data: inc, barWidth: '54%',
          itemStyle: { color: p.up, borderRadius: [5, 5, 0, 0] } },
        { name: 'out', type: 'bar', stack: 'w', data: dec, barWidth: '54%',
          itemStyle: { color: p.down, borderRadius: [5, 5, 0, 0] } },
      ],
    };
  };
}

// ---------- Backtest equity curve ----------
function buildEquity(data) {
  return (p) => ({
    grid: { left: 6, right: 14, top: 18, bottom: 6, containLabel: true },
    legend: { show: false },
    tooltip: { ...tooltipBase(p), trigger: 'axis',
      formatter: (a) => { let s = `<div style="font-weight:700;margin-bottom:4px">第 ${a[0].axisValue} 月</div>`;
        a.forEach(x => s += `<div style="display:flex;justify-content:space-between;gap:16px"><span style="color:${p.text3}">${x.seriesName}</span><b>${fmtM(x.value)}</b></div>`); return s; } },
    xAxis: { type: 'category', boundaryGap: false, data: data.map(d => d.i),
      axisLine: { lineStyle: { color: p.border } }, axisTick: { show: false },
      axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 10, interval: 11 } },
    yAxis: { type: 'value', scale: true, splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
      axisLabel: { color: p.text3, fontFamily: FONT_NUM, fontSize: 10, formatter: (v) => fmtM(v) } },
    series: [
      { name: '策略', type: 'line', data: data.map(d => d.strat), smooth: true, symbol: 'none',
        lineStyle: { color: p.accentStrong, width: 3 },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: withAlpha(p.accent, 0.25) }, { offset: 1, color: withAlpha(p.accent, 0.01) }]) } },
      { name: '大盤', type: 'line', data: data.map(d => d.bench), smooth: true, symbol: 'none',
        lineStyle: { color: p.text3, width: 1.5, type: 'dashed' } },
    ],
  });
}

// ---------- mini sparkline (kpi) ----------
function buildSpark(series, color) {
  return (p) => ({
    grid: { left: 0, right: 0, top: 2, bottom: 0 },
    xAxis: { type: 'category', show: false, boundaryGap: false, data: series.map((_, i) => i) },
    yAxis: { type: 'value', show: false, scale: true },
    series: [{ type: 'line', data: series, smooth: true, symbol: 'none',
      lineStyle: { color: color === 'up' ? p.up : color === 'down' ? p.down : p.accentStrong, width: 2 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: withAlpha(color === 'up' ? p.up : color === 'down' ? p.down : p.accent, 0.22) },
        { offset: 1, color: withAlpha(color === 'up' ? p.up : color === 'down' ? p.down : p.accent, 0) }]) } }],
  });
}

Object.assign(window, {
  EChart, buildTrend, buildDonut, buildPnlBar, buildRealized,
  buildWaterfall, buildEquity, buildSpark,
  fmtNum, fmtMoney, fmtM,
});
