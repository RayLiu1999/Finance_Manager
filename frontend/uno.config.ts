import { defineConfig, presetUno, presetAttributify, presetIcons } from 'unocss'

export default defineConfig({
  presets: [
    presetUno(),
    presetAttributify(),
    presetIcons({
      collections: {
        lucide: () => import('@iconify-json/lucide/icons.json').then(i => i.default),
      },
    }),
  ],
  // Brutalist design tokens as CSS variables — actual values in style.css
  // UnoCSS is used for utility layout helpers only; the visual design comes from brutalist CSS vars
  theme: {
    colors: {
      ink: '#0a0a08',
      paper: '#f4f0e8',
      yellow: '#ffe12a',
      red: '#e8251a',
      green: '#0d8a3e',
      blue: '#1a3ef0',
    },
    fontFamily: {
      bebas: ['"Bebas Neue"', 'sans-serif'],
      mono: ['"DM Mono"', 'monospace'],
      tight: ['"Inter Tight"', '"PingFang TC"', 'sans-serif'],
    },
  },
})
