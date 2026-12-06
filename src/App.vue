<script setup lang="ts">
import { onBeforeUnmount, onErrorCaptured, onMounted, ref } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import CommandPalette from '@/components/layout/CommandPalette.vue'
import { useAppErrorStore } from '@/stores/appError'

const appErrorStore = useAppErrorStore()

const sidebarOpen = ref(false)
const commandPaletteOpen = ref(false)
const viewKey = ref(0)

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tagName = target.tagName
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT'
}

function openSearch(): void {
  sidebarOpen.value = false
  commandPaletteOpen.value = true
}

function handleRetry(): void {
  appErrorStore.clear()
  viewKey.value += 1
}

function handleReload(): void {
  window.location.reload()
}

function handleGlobalKeydown(event: KeyboardEvent): void {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (commandPaletteOpen.value) {
      commandPaletteOpen.value = false
    } else {
      openSearch()
    }
    return
  }

  if (
    event.key === '/' &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !commandPaletteOpen.value &&
    !isEditableTarget(event.target)
  ) {
    event.preventDefault()
    openSearch()
  }
}

onErrorCaptured((error) => {
  if (import.meta.env.DEV) {
    console.error('[itools error boundary]', error)
  }
  appErrorStore.setRuntimeError()
  return false
})

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
})
</script>

<template>
  <div class="min-h-screen bg-paper text-stone-900 dark:bg-stone-950 dark:text-stone-100">
    <AppHeader
      :sidebar-open="sidebarOpen"
      @toggle-sidebar="sidebarOpen = !sidebarOpen"
      @open-search="openSearch"
    />

    <div class="mx-auto flex max-w-7xl gap-10 px-4 py-8 sm:px-6 lg:py-10">
      <AppSidebar :open="sidebarOpen" @close="sidebarOpen = false" />

      <main class="min-w-0 flex-1">
        <section
          v-if="appErrorStore.current"
          role="alert"
          class="flex flex-col items-start gap-4 rounded-lg border border-stone-300/80 bg-white p-6 sm:p-8 dark:border-stone-800 dark:bg-stone-900"
        >
          <span
            class="flex size-11 items-center justify-center rounded-md bg-rose-50 text-xl text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
            aria-hidden="true"
          >
            <i
              :class="[
                'bi leading-none',
                appErrorStore.current.kind === 'chunk' ? 'bi-cloud-slash' : 'bi-exclamation-triangle',
              ]"
            />
          </span>

          <div class="flex flex-col gap-1.5">
            <h1 class="text-2xl font-bold text-stone-950 dark:text-white">
              {{ appErrorStore.current.title }}
            </h1>
            <p class="max-w-lg text-sm leading-relaxed text-stone-600 dark:text-stone-400">
              {{ appErrorStore.current.message }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              class="inline-flex h-10 items-center gap-2 rounded-md bg-accent-600 px-4 text-sm font-medium text-white transition-colors hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              @click="handleReload"
            >
              <i class="bi bi-arrow-clockwise leading-none" aria-hidden="true" />
              <span>Reload page</span>
            </button>

            <button
              v-if="appErrorStore.current.kind === 'runtime'"
              type="button"
              class="inline-flex h-10 items-center gap-2 rounded-md border border-stone-300 bg-white px-4 text-sm font-medium text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400"
              @click="handleRetry"
            >
              <span>Try again</span>
            </button>

            <RouterLink
              to="/"
              class="inline-flex h-10 items-center gap-2 rounded-md border border-stone-300 bg-white px-4 text-sm font-medium text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400"
              @click="appErrorStore.clear()"
            >
              <span>Back to Home</span>
            </RouterLink>
          </div>
        </section>

        <RouterView v-else :key="viewKey" />
      </main>
    </div>

    <CommandPalette :open="commandPaletteOpen" @close="commandPaletteOpen = false" />
  </div>
</template>
