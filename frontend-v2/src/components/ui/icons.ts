/**
 * icons.ts — SVG 路徑圖示集合
 * 分離出來避免 <script setup> 不支援 ES export 的限制
 */
export const ICONS = {
  dash: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  holdings: 'M3 3v18h18M7 14l4-4 3 3 5-6',
  pnl: 'M3 3v18h18M7 16l3-3 2 2 4-5 3 2',
  cash: 'M2 7h20v10H2zM2 11h20M6 15h2',
  backtest: 'M12 2a10 10 0 100 20 10 10 0 000-20zM12 6v6l4 2',
  quote: 'M22 12h-4l-3 9L9 3l-3 9H2',
  sun: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6L4.2 4.2M19.8 19.8l-1.4-1.4M18.4 5.6l1.4-1.4M4.2 19.8l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  bell: 'M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
  arrowUp: 'M12 19V5M5 12l7-7 7 7',
  arrowDown: 'M12 5v14M19 12l-7 7-7-7',
  arrowUpRight: 'M7 17L17 7M7 7h10v10',
  plus: 'M12 5v14M5 12h14',
  target: 'M12 12m-9 0a9 9 0 1018 0 9 9 0 10-18 0M12 12m-5 0a5 5 0 1010 0 5 5 0 10-10 0M12 12m-1 0a1 1 0 102 0 1 1 0 10-2 0',
  wallet: 'M3 7h18v12H3zM3 7l2-4h14l2 4M16 13h2',
  flame: 'M12 2s4 4 4 8a4 4 0 01-8 0c0-1 .5-2 1-2.5C9 9 12 6 12 2z',
  layers: 'M12 2l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
  sliders: 'M4 6h16M4 12h16M4 18h16M8 6v0M16 12v0M10 18v0',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  filter: 'M3 5h18l-7 8v6l-4-2v-4z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M18 6L6 18M6 6l12 12',
  zap: 'M13 2L3 14h7l-1 8 10-12h-7l1-8z',
  globe: 'M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20',
  trend: 'M3 17l6-6 4 4 8-8M21 7v5M21 7h-5',
  clock: 'M12 2a10 10 0 100 20 10 10 0 000-20zM12 7v5l3 2',
  check: 'M20 6L9 17l-5-5',
  spark: 'M12 3l2 6 6 .5-4.5 4 1.5 6-5-3.5-5 3.5 1.5-6L4 9.5 10 9z',
  chartBar: 'M3 3v18h18M7 16V10M12 16V6M17 16V13',
  activity: 'M22 12h-4l-3 9L9 3l-3 9H2',
  settings: 'M12 2a4.5 4.5 0 100 9 4.5 4.5 0 000-9zM12 15a7 7 0 00-7 7h14a7 7 0 00-7-7z',
} as const

export type IconName = keyof typeof ICONS
