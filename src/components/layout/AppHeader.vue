<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { RouterLink } from 'vue-router'
import { useThemeStore, type ThemePreference } from '@/stores/theme'
import { useToolsStore } from '@/stores/tools'

interface ThemeOption {
  value: ThemePreference
  label: string
  icon: string
}

const DEFAULT_THEME_OPTION: ThemeOption = {
  value: 'system',
  label: 'System',
  icon: 'bi-circle-half',
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: 'light', label: 'Light', icon: 'bi-sun' },
  { value: 'dark', label: 'Dark', icon: 'bi-moon-stars' },
  DEFAULT_THEME_OPTION,
]

defineProps<{
  sidebarOpen: boolean
}>()

const emit = defineEmits<{
  'toggle-sidebar': []
  'open-search': []
}>()

const themeStore = useThemeStore()
const toolsStore = useToolsStore()

const themeMenuId = useId()
const themeMenuOpen = ref(false)
const themeContainerRef = ref<HTMLElement | null>(null)
const themeTriggerRef = ref<HTMLButtonElement | null>(null)
const menuItemRefs = ref<HTMLButtonElement[]>([])

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)

const shortcutLabel = isMac ? '⌘K' : 'Ctrl K'

const currentThemeOption = computed<ThemeOption>(
  () => THEME_OPTIONS.find((option) => option.value === themeStore.preference) ?? DEFAULT_THEME_OPTION,
)

function focusMenuItem(index: number): void {
  menuItemRefs.value[index]?.focus()
}

function openThemeMenu(focusIndex?: number): void {
  themeMenuOpen.value = true
  void nextTick(() => {
    const activeIndex =
      focusIndex ?? THEME_OPTIONS.findIndex((option) => option.value === themeStore.preference)
    focusMenuItem(activeIndex >= 0 ? activeIndex : 0)
  })
}

function closeThemeMenu(restoreFocus = false): void {
  if (!themeMenuOpen.value) return
  themeMenuOpen.value = false
  if (restoreFocus) {
    themeTriggerRef.value?.focus()
  }
}

function toggleThemeMenu(): void {
  if (themeMenuOpen.value) {
    closeThemeMenu(false)
  } else {
    openThemeMenu()
  }
}

function selectTheme(preference: ThemePreference): void {
  themeStore.setPreference(preference)
  closeThemeMenu(true)
}

function handleTriggerKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    openThemeMenu(0)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    openThemeMenu(THEME_OPTIONS.length - 1)
  }
}

function handleMenuKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeThemeMenu(true)
    return
  }

  if (event.key === 'Tab') {
    closeThemeMenu(false)
    return
  }

  const currentIndex = menuItemRefs.value.findIndex((el) => el === document.activeElement)
  const total = THEME_OPTIONS.length

  if (event.key === 'ArrowDown') {
    event.preventDefault()
    focusMenuItem((currentIndex + 1 + total) % total)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    focusMenuItem((currentIndex - 1 + total) % total)
  } else if (event.key === 'Home') {
    event.preventDefault()
    focusMenuItem(0)
  } else if (event.key === 'End') {
    event.preventDefault()
    focusMenuItem(total - 1)
  }
}

function handleOpenSearch(): void {
  closeThemeMenu(false)
  emit('open-search')
}

function handleDocumentPointerDown(event: PointerEvent): void {
  if (!themeMenuOpen.value) return
  const target = event.target
  if (target instanceof Node && !themeContainerRef.value?.contains(target)) {
    closeThemeMenu(false)
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown)
})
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

      <button
        type="button"
        aria-label="Search tools"
        class="ml-auto flex h-10 flex-1 items-center gap-2.5 rounded-md border border-stone-300 bg-white px-3 text-left text-sm text-stone-500 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 sm:max-w-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-400 dark:hover:border-stone-400"
        @click="handleOpenSearch"
      >
        <i class="bi bi-search shrink-0 text-sm leading-none text-stone-400" aria-hidden="true" />
        <span class="min-w-0 flex-1 truncate">
          {{ toolsStore.searchQuery.trim() || 'Search tools...' }}
        </span>
        <kbd
          class="hidden shrink-0 rounded border border-stone-300 bg-stone-50 px-1.5 py-0.5 font-mono text-[11px] text-stone-500 sm:inline-block dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400"
        >
          {{ shortcutLabel }}
        </kbd>
      </button>

      <div ref="themeContainerRef" class="relative shrink-0">
        <button
          ref="themeTriggerRef"
          type="button"
          aria-haspopup="menu"
          :aria-expanded="themeMenuOpen"
          :aria-controls="themeMenuId"
          :aria-label="`Theme: ${currentThemeOption.label}`"
          :title="`Theme: ${currentThemeOption.label}`"
          class="inline-flex h-10 items-center gap-1.5 rounded-md border border-stone-300 px-2.5 text-sm text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:text-stone-200 dark:hover:border-stone-400"
          @click="toggleThemeMenu"
          @keydown="handleTriggerKeydown"
        >
          <i :class="['bi text-base leading-none', currentThemeOption.icon]" aria-hidden="true" />
          <i class="bi bi-chevron-down text-[10px] leading-none text-stone-500 dark:text-stone-400" aria-hidden="true" />
        </button>

        <div
          v-if="themeMenuOpen"
          :id="themeMenuId"
          role="menu"
          aria-label="Theme preference"
          class="absolute right-0 mt-2 w-36 rounded-lg border border-stone-300/80 bg-white p-1 dark:border-stone-700 dark:bg-stone-900"
          @keydown="handleMenuKeydown"
        >
          <button
            v-for="option in THEME_OPTIONS"
            :key="option.value"
            ref="menuItemRefs"
            type="button"
            role="menuitemradio"
            :aria-checked="themeStore.preference === option.value"
            :class="[
              'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-500',
              themeStore.preference === option.value
                ? 'bg-accent-50 font-medium text-accent-800 dark:bg-accent-950/60 dark:text-accent-200'
                : 'text-stone-700 hover:bg-stone-100 hover:text-stone-950 dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white',
            ]"
            @click="selectTheme(option.value)"
          >
            <span class="flex items-center gap-2.5">
              <i :class="['bi text-sm leading-none', option.icon]" aria-hidden="true" />
              <span>{{ option.label }}</span>
            </span>
            <i
              v-if="themeStore.preference === option.value"
              class="bi bi-check2 text-sm leading-none text-accent-600 dark:text-accent-400"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </div>
  </header>
</template>
