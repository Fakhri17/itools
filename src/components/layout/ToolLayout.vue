<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { ToolMeta } from '@/types/tool'
import { getCategoryById, getRelatedTools } from '@/registry'
import { useToolsStore } from '@/stores/tools'
import ToolCard from '@/components/ui/ToolCard.vue'

const props = defineProps<{
  meta: ToolMeta
}>()

const toolsStore = useToolsStore()
const category = computed(() => getCategoryById(props.meta.category))
const relatedTools = computed(() => getRelatedTools(props.meta.slug, 4))
const favorite = computed(() => toolsStore.isFavorite(props.meta.slug))
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="flex flex-col gap-5">
      <nav
        aria-label="Breadcrumb"
        class="flex flex-wrap items-center gap-2 font-mono text-xs text-stone-500 dark:text-stone-400"
      >
        <RouterLink to="/" class="hover:text-accent-700 dark:hover:text-accent-400">Beranda</RouterLink>
        <span aria-hidden="true" class="text-stone-300 dark:text-stone-600">/</span>
        <RouterLink
          v-if="category"
          :to="`/kategori/${category.id}`"
          class="hover:text-accent-700 dark:hover:text-accent-400"
        >
          {{ category.name }}
        </RouterLink>
        <span v-if="category" aria-hidden="true" class="text-stone-300 dark:text-stone-600">/</span>
        <span class="text-stone-800 dark:text-stone-200" aria-current="page">{{ meta.name }}</span>
      </nav>

      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="flex min-w-0 items-start gap-4">
          <span
            class="flex size-12 shrink-0 items-center justify-center rounded-md bg-stone-950 text-xl text-paper dark:bg-stone-100 dark:text-stone-950"
            aria-hidden="true"
          >
            <i :class="['bi', meta.icon, 'leading-none']" />
          </span>
          <div class="min-w-0">
            <h1 class="text-3xl leading-tight font-bold text-stone-950 sm:text-4xl dark:text-white">
              {{ meta.name }}
            </h1>
            <p class="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-stone-600 dark:text-stone-400">
              {{ meta.description }}
            </p>
          </div>
        </div>

        <button
          type="button"
          :aria-pressed="favorite"
          :class="[
            'inline-flex h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
            favorite
              ? 'border-accent-600 bg-accent-50 text-accent-800 dark:border-accent-400 dark:bg-accent-950/50 dark:text-accent-200'
              : 'border-stone-300 text-stone-800 hover:border-stone-900 dark:border-stone-700 dark:text-stone-200 dark:hover:border-stone-400',
          ]"
          @click="toolsStore.toggleFavorite(meta.slug)"
        >
          <i :class="['bi leading-none', favorite ? 'bi-star-fill' : 'bi-star']" aria-hidden="true" />
          <span>{{ favorite ? 'Difavoritkan' : 'Favorit' }}</span>
        </button>
      </div>
    </header>

    <section
      class="rounded-lg border border-stone-300/80 bg-white p-4 sm:p-6 dark:border-stone-800 dark:bg-stone-900"
    >
      <slot />
    </section>

    <section v-if="relatedTools.length > 0" class="flex flex-col gap-4">
      <div class="flex items-center gap-3">
        <h2
          class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400"
        >
          Tools terkait
        </h2>
        <span class="h-px flex-1 bg-stone-300/80 dark:bg-stone-800" aria-hidden="true" />
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ToolCard v-for="item in relatedTools" :key="item.slug" :tool="item" />
      </div>
    </section>
  </div>
</template>
