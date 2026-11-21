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
    class="group relative flex items-start gap-3 rounded-lg border border-stone-300/80 bg-white p-4 transition-colors hover:border-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-500"
  >
    <RouterLink
      :to="`/${tool.slug}`"
      class="flex min-w-0 flex-1 items-start gap-3.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-500"
    >
      <span
        class="flex size-10 shrink-0 items-center justify-center rounded-md bg-stone-100 text-lg text-stone-800 transition-colors group-hover:bg-accent-600 group-hover:text-white dark:bg-stone-800 dark:text-stone-200 dark:group-hover:bg-accent-500 dark:group-hover:text-stone-950"
        aria-hidden="true"
      >
        <i :class="['bi', tool.icon, 'leading-none']" />
      </span>
      <div class="min-w-0 pt-0.5">
        <h3
          class="flex items-center gap-1.5 text-[17px] leading-snug font-semibold text-stone-950 dark:text-white"
        >
          <span class="truncate">{{ tool.name }}</span>
          <i
            class="bi bi-arrow-right text-sm leading-none text-accent-600 opacity-0 transition duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-accent-400"
            aria-hidden="true"
          />
        </h3>
        <p class="mt-1 line-clamp-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          {{ tool.description }}
        </p>
      </div>
    </RouterLink>

    <button
      type="button"
      :aria-label="favorite ? `Hapus ${tool.name} dari favorit` : `Tambahkan ${tool.name} ke favorit`"
      :aria-pressed="favorite"
      :class="[
        'inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:hover:bg-stone-800',
        favorite
          ? 'text-accent-600 dark:text-accent-400'
          : 'text-stone-400 hover:text-stone-800 dark:text-stone-500 dark:hover:text-stone-200',
      ]"
      @click.stop="handleToggleFavorite"
    >
      <i :class="['bi leading-none', favorite ? 'bi-star-fill' : 'bi-star']" aria-hidden="true" />
    </button>
  </article>
</template>
