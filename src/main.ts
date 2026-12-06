import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { canAttemptChunkReload, recordChunkReloadAttempt } from './lib/chunkRecovery'
import { useAppErrorStore } from './stores/appError'
import { useThemeStore } from './stores/theme'
import './assets/main.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
useThemeStore(pinia).init()
app.use(router)

app.mount('#app')

window.addEventListener('vite:preloadError', (event) => {
  const targetPath = window.location.pathname + window.location.search
  if (canAttemptChunkReload(targetPath)) {
    event.preventDefault()
    recordChunkReloadAttempt(targetPath)
    window.location.reload()
    return
  }
  useAppErrorStore(pinia).setChunkError()
})

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
