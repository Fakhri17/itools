import { ref } from 'vue'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'itools:theme'

function readInitialDark(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'dark') return true
    if (saved === 'light') return false
  } catch {
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
}

function applyThemeClass(dark: boolean): void {
  document.documentElement.classList.toggle('dark', dark)
}

export const useThemeStore = defineStore('theme', () => {
  const isDark = ref<boolean>(false)

  function init(): void {
    isDark.value = readInitialDark()
    applyThemeClass(isDark.value)
  }

  function toggle(): void {
    isDark.value = !isDark.value
    applyThemeClass(isDark.value)
    try {
      localStorage.setItem(STORAGE_KEY, isDark.value ? 'dark' : 'light')
    } catch {
    }
  }

  return {
    isDark,
    init,
    toggle,
  }
})
