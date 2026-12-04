<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { categories, getToolsByCategory, tools } from '@/registry'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const route = useRoute()

const linkBase =
  '-ml-px flex items-center justify-between border-l-2 py-1.5 pr-1 pl-3.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500'
const linkActive = 'border-accent-600 font-semibold text-stone-950 dark:border-accent-400 dark:text-white'
const linkIdle =
  'border-transparent text-stone-600 hover:border-stone-400 hover:text-stone-950 dark:text-stone-400 dark:hover:border-stone-500 dark:hover:text-white'

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && props.open) {
    emit('close')
  }
}

watch(
  () => route.fullPath,
  () => {
    if (props.open) {
      emit('close')
    }
  },
)

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-40 bg-stone-950/40 lg:hidden"
      aria-hidden="true"
      @click="emit('close')"
    />
  </Teleport>

  <aside
    aria-label="Category navigation"
    :class="[
      'fixed inset-y-0 left-0 z-50 w-72 shrink-0 transform border-r border-stone-900/10 bg-paper px-5 py-6 transition-transform duration-200 lg:static lg:z-auto lg:block lg:w-52 lg:translate-x-0 lg:border-r-0 lg:bg-transparent lg:p-0 dark:border-white/10 dark:bg-stone-950 lg:dark:bg-transparent',
      open ? 'translate-x-0' : '-translate-x-full',
    ]"
  >
    <div class="mb-6 flex items-center justify-between lg:hidden">
      <span class="font-display text-xl font-bold tracking-tight text-stone-950 dark:text-white">Menu</span>
      <button
        type="button"
        aria-label="Close category menu"
        class="inline-flex size-9 items-center justify-center rounded-md text-stone-600 hover:bg-stone-900/5 focus-visible:outline-2 focus-visible:outline-accent-500 dark:text-stone-300 dark:hover:bg-white/10"
        @click="emit('close')"
      >
        <i class="bi bi-x-lg leading-none" aria-hidden="true" />
      </button>
    </div>

    <nav class="sticky top-26 flex flex-col">
      <div class="flex flex-col border-l border-stone-300 dark:border-stone-800">
        <RouterLink
          to="/"
          :class="[linkBase, route.name === 'home' ? linkActive : linkIdle]"
        >
          <span>All tools</span>
          <span class="font-mono text-xs tabular-nums text-stone-400 dark:text-stone-500">
            {{ tools.length }}
          </span>
        </RouterLink>
      </div>

      <p
        class="mt-7 mb-2 font-mono text-[11px] font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400"
      >
        Categories
      </p>

      <div class="flex flex-col border-l border-stone-300 dark:border-stone-800">
        <RouterLink
          v-for="cat in categories"
          :key="cat.id"
          :to="`/kategori/${cat.id}`"
          :class="[
            linkBase,
            route.name === 'category' && route.params.category === cat.id ? linkActive : linkIdle,
          ]"
        >
          <span class="flex items-center gap-2.5">
            <i :class="['bi', cat.icon, 'text-[15px] leading-none']" aria-hidden="true" />
            <span>{{ cat.name }}</span>
          </span>
          <span class="font-mono text-xs tabular-nums text-stone-400 dark:text-stone-500">
            {{ getToolsByCategory(cat.id).length }}
          </span>
        </RouterLink>
      </div>
    </nav>
  </aside>
</template>
