<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { categories, getCategoryById, getToolBySlug, getToolsByCategory, tools } from '@/registry'
import { searchTools } from '@/lib/toolSearch'
import { useToolsStore } from '@/stores/tools'
import type { RegisteredTool } from '@/types/tool'
import ToolCard from '@/components/ui/ToolCard.vue'

const toolsStore = useToolsStore()

const normalizedQuery = computed(() => toolsStore.searchQuery.trim())

const filteredTools = computed<RegisteredTool[]>(() =>
  searchTools(tools, normalizedQuery.value, {
    getCategoryName: (id) => getCategoryById(id)?.name,
  }),
)

const favoriteTools = computed<RegisteredTool[]>(() =>
  toolsStore.favorites
    .map((slug) => getToolBySlug(slug))
    .filter((tool): tool is RegisteredTool => tool !== undefined),
)

const recentTools = computed<RegisteredTool[]>(() =>
  toolsStore.recent
    .map((slug) => getToolBySlug(slug))
    .filter((tool): tool is RegisteredTool => tool !== undefined),
)

const categorizedGroups = computed(() =>
  categories
    .map((category) => ({
      category,
      items: getToolsByCategory(category.id),
    }))
    .filter((group) => group.items.length > 0),
)
</script>

<template>
  <div class="flex flex-col gap-12">
    <section
      v-if="!normalizedQuery"
      class="flex flex-col gap-5 border-b border-stone-300/80 pb-10 dark:border-stone-800"
    >
      <p
        class="font-mono text-xs font-medium tracking-[0.14em] text-accent-700 uppercase dark:text-accent-400"
      >
        {{ tools.length }} tools &middot; free &middot; no sign-up
      </p>
      <h1
        class="max-w-3xl text-4xl leading-[1.05] font-bold text-stone-950 sm:text-5xl lg:text-[3.5rem] dark:text-white"
      >
        Simple tools for everyday tasks.
      </h1>
      <p class="max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg dark:text-stone-400">
        Format JSON, make passwords, check an IP, and more. Most tools run on your device, so your
        data stays with you.
      </p>
    </section>

    <section v-if="normalizedQuery" class="flex flex-col gap-5">
      <div
        class="flex flex-wrap items-end justify-between gap-3 border-b border-stone-300/80 pb-4 dark:border-stone-800"
      >
        <div>
          <p class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            {{ filteredTools.length }} {{ filteredTools.length === 1 ? 'result' : 'results' }}
          </p>
          <h1 class="mt-1 text-2xl font-bold text-stone-950 dark:text-white">
            &ldquo;{{ toolsStore.searchQuery.trim() }}&rdquo;
          </h1>
        </div>
        <button
          type="button"
          class="rounded-sm text-sm font-medium text-stone-700 underline decoration-stone-300 underline-offset-4 hover:text-accent-700 hover:decoration-accent-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-stone-300 dark:decoration-stone-600 dark:hover:text-accent-400"
          @click="toolsStore.clearSearch()"
        >
          Clear search
        </button>
      </div>

      <div
        v-if="filteredTools.length > 0"
        class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
      >
        <ToolCard v-for="tool in filteredTools" :key="tool.slug" :tool="tool" />
      </div>
      <div
        v-else
        class="flex flex-col items-center gap-2 rounded-lg border border-dashed border-stone-400 px-6 py-12 text-center dark:border-stone-700"
      >
        <i class="bi bi-search text-2xl leading-none text-stone-400" aria-hidden="true" />
        <p class="text-sm text-stone-600 dark:text-stone-400">
          No tools match that search.
        </p>
      </div>
    </section>

    <template v-else>
      <section v-if="recentTools.length > 0" class="flex flex-col gap-4">
        <div class="flex items-center gap-3">
          <h2
            class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400"
          >
            Recently used
          </h2>
          <span class="h-px flex-1 bg-stone-300/80 dark:bg-stone-800" aria-hidden="true" />
          <button
            type="button"
            class="rounded-sm font-mono text-xs text-stone-500 transition-colors hover:text-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-stone-400 dark:hover:text-accent-400"
            @click="toolsStore.clearRecent()"
          >
            Clear history
          </button>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <ToolCard v-for="tool in recentTools" :key="tool.slug" :tool="tool" />
        </div>
      </section>

      <section v-if="favoriteTools.length > 0" class="flex flex-col gap-4">
        <div class="flex items-center gap-3">
          <h2
            class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400"
          >
            Favorites
          </h2>
          <span class="h-px flex-1 bg-stone-300/80 dark:bg-stone-800" aria-hidden="true" />
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <ToolCard v-for="tool in favoriteTools" :key="tool.slug" :tool="tool" />
        </div>
      </section>

      <section
        v-for="group in categorizedGroups"
        :key="group.category.id"
        class="flex flex-col gap-4"
      >
        <div
          class="flex items-end justify-between gap-3 border-b border-stone-300/80 pb-3 dark:border-stone-800"
        >
          <h2 class="flex items-baseline gap-2.5 text-xl font-bold text-stone-950 dark:text-white">
            <span>{{ group.category.name }}</span>
            <span class="font-mono text-xs font-normal tracking-normal text-stone-400 tabular-nums">
              {{ String(group.items.length).padStart(2, '0') }}
            </span>
          </h2>
          <RouterLink
            :to="`/kategori/${group.category.id}`"
            class="group inline-flex items-center gap-1 rounded-sm text-sm font-medium text-stone-600 hover:text-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-stone-400 dark:hover:text-accent-400"
          >
            View all
            <i
              class="bi bi-arrow-right text-xs leading-none transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </RouterLink>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <ToolCard v-for="tool in group.items" :key="tool.slug" :tool="tool" />
        </div>
      </section>
    </template>
  </div>
</template>
