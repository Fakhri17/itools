<script setup lang="ts">
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useThemeStore } from '@/stores/theme'
import { useToolsStore } from '@/stores/tools'

defineProps<{
  sidebarOpen: boolean
}>()

const emit = defineEmits<{
  'toggle-sidebar': []
}>()

const route = useRoute()
const router = useRouter()
const themeStore = useThemeStore()
const toolsStore = useToolsStore()

function onSearchInput(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  toolsStore.searchQuery = value
  if (route.name !== 'home' && value.trim().length > 0) {
    void router.push({ name: 'home' })
  }
}
</script>

<template>
  <header
    class="sticky top-0 z-30 border-b border-stone-900/10 bg-paper/85 backdrop-blur-md dark:border-white/10 dark:bg-stone-950/85"
  >
    <div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-4 sm:px-6">
      <button
        type="button"
        :aria-expanded="sidebarOpen"
        aria-label="Open category menu"
        class="inline-flex size-10 items-center justify-center rounded-md border border-stone-300 text-lg text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 lg:hidden dark:border-stone-700 dark:text-stone-200 dark:hover:border-stone-400"
        @click="emit('toggle-sidebar')"
      >
        <i class="bi bi-list leading-none" aria-hidden="true" />
      </button>

      <RouterLink
        to="/"
        class="shrink-0 rounded-sm font-display text-2xl leading-none font-extrabold tracking-tight text-stone-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500 dark:text-white"
        @click="toolsStore.clearSearch()"
      >
        <span class="text-accent-600 dark:text-accent-400">i</span>tools
      </RouterLink>

      <div class="relative ml-auto flex-1 sm:max-w-sm">
        <i
          class="bi bi-search pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm leading-none text-stone-400"
          aria-hidden="true"
        />
        <input
          :value="toolsStore.searchQuery"
          type="search"
          placeholder="Search tools..."
          aria-label="Search tools"
          class="h-10 w-full rounded-md border border-stone-300 bg-white pr-9 pl-9 text-sm text-stone-900 transition placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-accent-400"
          @input="onSearchInput"
        />
        <button
          v-if="toolsStore.searchQuery"
          type="button"
          aria-label="Clear search"
          class="absolute top-1/2 right-2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-sm text-xs text-stone-400 hover:text-stone-800 focus-visible:outline-2 focus-visible:outline-accent-500 dark:hover:text-stone-100"
          @click="toolsStore.clearSearch()"
        >
          <i class="bi bi-x-lg leading-none" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        :aria-label="themeStore.isDark ? 'Switch to light mode' : 'Switch to dark mode'"
        class="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-stone-300 text-base text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:text-stone-200 dark:hover:border-stone-400"
        @click="themeStore.toggle()"
      >
        <i :class="['bi leading-none', themeStore.isDark ? 'bi-sun' : 'bi-moon-stars']" aria-hidden="true" />
      </button>
    </div>
  </header>
</template>
