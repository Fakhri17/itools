import { ref } from 'vue'
import { defineStore } from 'pinia'

const FAVORITES_KEY = 'itools:favorites'
const RECENT_KEY = 'itools:recent'
const MAX_RECENT = 8

function readStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    return []
  }
}

function writeStringArray(key: string, values: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(values))
  } catch {
  }
}

export const useToolsStore = defineStore('tools', () => {
  const favorites = ref<string[]>(readStringArray(FAVORITES_KEY))
  const recent = ref<string[]>(readStringArray(RECENT_KEY))
  const searchQuery = ref<string>('')

  function isFavorite(slug: string): boolean {
    return favorites.value.includes(slug)
  }

  function toggleFavorite(slug: string): void {
    if (isFavorite(slug)) {
      favorites.value = favorites.value.filter((item) => item !== slug)
    } else {
      favorites.value = [slug, ...favorites.value]
    }
    writeStringArray(FAVORITES_KEY, favorites.value)
  }

  function recordRecent(slug: string): void {
    const filtered = recent.value.filter((item) => item !== slug)
    recent.value = [slug, ...filtered].slice(0, MAX_RECENT)
    writeStringArray(RECENT_KEY, recent.value)
  }

  function clearRecent(): void {
    recent.value = []
    writeStringArray(RECENT_KEY, recent.value)
  }

  function clearSearch(): void {
    searchQuery.value = ''
  }

  return {
    favorites,
    recent,
    searchQuery,
    isFavorite,
    toggleFavorite,
    recordRecent,
    clearRecent,
    clearSearch,
  }
})
