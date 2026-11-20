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
      class="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
      aria-hidden="true"
      @click="emit('close')"
    />
  </Teleport>

  <aside
    aria-label="Navigasi kategori"
    :class="[
      'fixed inset-y-0 left-0 z-50 w-64 shrink-0 transform border-r border-slate-200 bg-white p-4 transition-transform duration-200 lg:static lg:z-auto lg:block lg:translate-x-0 lg:border-r-0 lg:bg-transparent lg:p-0 dark:border-slate-800 dark:bg-slate-950 lg:dark:bg-transparent',
      open ? 'translate-x-0' : '-translate-x-full',
    ]"
  >
    <div class="mb-4 flex items-center justify-between lg:hidden">
      <span class="text-base font-bold text-slate-900 dark:text-white">Kategori</span>
      <button
        type="button"
        aria-label="Tutup menu kategori"
        class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        @click="emit('close')"
      >
        <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z"
          />
        </svg>
      </button>
    </div>

    <nav class="sticky top-22 flex flex-col gap-1">
      <RouterLink
        to="/"
        :class="[
          'flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
          route.name === 'home'
            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900',
        ]"
      >
        <span class="flex items-center gap-2.5">
          <i class="bi bi-grid text-base leading-none" aria-hidden="true" />
          <span>Semua Tools</span>
        </span>
        <span class="text-xs text-slate-500 dark:text-slate-400">{{ tools.length }}</span>
      </RouterLink>

      <p
        class="mt-4 mb-1 px-3 text-xs font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500"
      >
        Kategori
      </p>

      <RouterLink
        v-for="cat in categories"
        :key="cat.id"
        :to="`/kategori/${cat.id}`"
        :class="[
          'flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
          route.name === 'category' && route.params.category === cat.id
            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900',
        ]"
      >
        <span class="flex items-center gap-2.5">
          <i :class="['bi', cat.icon, 'text-base leading-none']" aria-hidden="true" />
          <span>{{ cat.name }}</span>
        </span>
        <span class="text-xs text-slate-500 dark:text-slate-400">
          {{ getToolsByCategory(cat.id).length }}
        </span>
      </RouterLink>
    </nav>
  </aside>
</template>
