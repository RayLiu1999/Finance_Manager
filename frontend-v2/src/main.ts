import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

// UnoCSS 虛擬入口（必須在 CSS 前引入）
import 'virtual:uno.css'
// Design System CSS
import './style.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
