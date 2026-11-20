<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { categories, getToolBySlug, getToolsByCategory, tools } from '@/registry'
import { useToolsStore } from '@/stores/tools'
import type { RegisteredTool } from '@/types/tool'
import ToolCard from '@/components/ui/ToolCard.vue'

const toolsStore = useToolsStore()

const normalizedQuery = computed(() => toolsStore.searchQuery.trim().toLowerCase())

const filteredTools = computed<RegisteredTool[]>(() => {
  const query = normalizedQuery.value
  if (!query) return []

  return tools.filter((tool) => {
    const inName = tool.name.toLowerCase().includes(query)
    const inDesc = tool.description.toLowerCase().includes(query)
    const inTags = tool.tags.some((tag) => tag.toLowerCase().includes(query))
    return inName || inDesc || inTags
  })
})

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
  <div class="flex flex-col gap-8">
    <section
      v-if="!normalizedQuery"
      class="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
        Tools Internet Gratis di Browser
      </h1>
      <p class="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base dark:text-slate-400">
        Kumpulan alat bantu cepat untuk developer dan kebutuhan harian. Sebagian besar berjalan 100%
        offline langsung di browser tanpa mengirim data ke server.
      </p>
    </section>

    <section v-if="normalizedQuery" class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h1 class="text-lg font-semibold text-slate-900 dark:text-white">
          Hasil pencarian untuk "{{ toolsStore.searchQuery.trim() }}" ({{ filteredTools.length }})
        </h1>
        <button
          type="button"
          class="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          @click="toolsStore.clearSearch()"
        >
          Reset pencarian
        </button>
      </div>

      <div v-if="filteredTools.length > 0" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ToolCard v-for="tool in filteredTools" :key="tool.slug" :tool="tool" />
      </div>
      <div
        v-else
        class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900"
      >
        <p class="text-sm text-slate-600 dark:text-slate-400">
          Tidak ada tool yang cocok dengan kata kunci tersebut.
        </p>
      </div>
    </section>

    <template v-else>
      <section v-if="recentTools.length > 0" class="flex flex-col gap-3">
        <h2 class="text-base font-semibold text-slate-900 dark:text-white">Terakhir dipakai</h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ToolCard v-for="tool in recentTools" :key="tool.slug" :tool="tool" />
        </div>
      </section>

      <section v-if="favoriteTools.length > 0" class="flex flex-col gap-3">
        <h2 class="text-base font-semibold text-slate-900 dark:text-white">Favorit</h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ToolCard v-for="tool in favoriteTools" :key="tool.slug" :tool="tool" />
        </div>
      </section>

      <section
        v-for="group in categorizedGroups"
        :key="group.category.id"
        class="flex flex-col gap-3"
      >
        <div class="flex items-center justify-between gap-2">
          <h2 class="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <i :class="['bi', group.category.icon, 'text-slate-500 dark:text-slate-400']" aria-hidden="true" />
            <span>{{ group.category.name }}</span>
          </h2>
          <RouterLink
            :to="`/kategori/${group.category.id}`"
            class="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Lihat semua
          </RouterLink>
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ToolCard v-for="tool in group.items" :key="tool.slug" :tool="tool" />
        </div>
      </section>
    </template>
  </div>
</template>
