import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export type ThemePreference = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'itools:theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

function readSavedPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'dark' || saved === 'light' || saved === 'system') {
      return saved
    }
  } catch {
  }
  return 'system'
}

function writeSavedPreference(preference: ThemePreference): void {
  try {
    if (preference === 'system') {
      localStorage.removeItem(STORAGE_KEY)
    } else {
      localStorage.setItem(STORAGE_KEY, preference)
    }
  } catch {
  }
}

function applyThemeClass(dark: boolean): void {
  document.documentElement.classList.toggle('dark', dark)
}

export const useThemeStore = defineStore('theme', () => {
  const preference = ref<ThemePreference>('system')
  const systemDark = ref<boolean>(false)
  let initialized = false

  const isDark = computed<boolean>(
    () => preference.value === 'dark' || (preference.value === 'system' && systemDark.value),
  )

  function syncDom(): void {
    applyThemeClass(isDark.value)
  }

  function handleMediaChange(event: MediaQueryListEvent): void {
    systemDark.value = event.matches
    if (preference.value === 'system') {
      syncDom()
    }
  }

  function init(): void {
    if (initialized) return
    initialized = true

    const media = window.matchMedia?.(DARK_QUERY)
    systemDark.value = media?.matches ?? false
    preference.value = readSavedPreference()
    syncDom()

    media?.addEventListener('change', handleMediaChange)
  }

  function setPreference(next: ThemePreference): void {
    preference.value = next
    syncDom()
    writeSavedPreference(next)
  }

  return {
    preference,
    isDark,
    init,
    setPreference,
  }
})
