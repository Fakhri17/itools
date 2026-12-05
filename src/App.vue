<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterView } from 'vue-router'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import CommandPalette from '@/components/layout/CommandPalette.vue'

const sidebarOpen = ref(false)
const commandPaletteOpen = ref(false)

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
        <RouterView />
      </main>
    </div>

    <CommandPalette :open="commandPaletteOpen" @close="commandPaletteOpen = false" />
  </div>
</template>
