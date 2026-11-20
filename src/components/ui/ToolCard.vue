<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { ToolMeta } from '@/types/tool'
import { useToolsStore } from '@/stores/tools'

const props = defineProps<{
  tool: ToolMeta
}>()

const toolsStore = useToolsStore()
const favorite = computed(() => toolsStore.isFavorite(props.tool.slug))

function handleToggleFavorite(): void {
  toolsStore.toggleFavorite(props.tool.slug)
}
</script>

<template>
  <article
    class="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
  >
    <div class="flex items-start justify-between gap-3">
      <RouterLink
        :to="`/${tool.slug}`"
        class="flex min-w-0 flex-1 items-start gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500"
      >
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          aria-hidden="true"
        >
          <i :class="['bi', tool.icon, 'leading-none']" />
        </span>
        <div class="min-w-0">
          <h3
            class="truncate text-base font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-400"
          >
            {{ tool.name }}
          </h3>
          <p class="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
            {{ tool.description }}
          </p>
        </div>
      </RouterLink>

      <button
        type="button"
        :aria-label="favorite ? `Hapus ${tool.name} dari favorit` : `Tambahkan ${tool.name} ke favorit`"
        :aria-pressed="favorite"
        class="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:hover:bg-slate-800"
        @click.stop="handleToggleFavorite"
      >
        <svg
          class="h-5 w-5"
          :class="favorite ? 'fill-amber-400 text-amber-400' : 'fill-none'"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="1.75"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
          />
        </svg>
      </button>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-1.5">
      <span
        v-if="tool.offline"
        class="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
      >
        Offline
      </span>
      <span
        v-if="tool.externalApi"
        class="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
      >
        API: {{ tool.externalApi }}
      </span>
      <span
        v-if="tool.status === 'beta'"
        class="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
      >
        Beta
      </span>
    </div>
  </article>
</template>
