<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getCategoryById, getToolsByCategory } from '@/registry'
import ToolCard from '@/components/ui/ToolCard.vue'

const route = useRoute()

const categoryId = computed(() =>
  typeof route.params.category === 'string' ? route.params.category : '',
)
const category = computed(() => getCategoryById(categoryId.value))
const categoryTools = computed(() => getToolsByCategory(categoryId.value))
</script>

<template>
  <div v-if="category" class="flex flex-col gap-8">
    <header class="flex flex-col gap-5 border-b border-stone-300/80 pb-8 dark:border-stone-800">
      <nav
        aria-label="Breadcrumb"
        class="flex items-center gap-2 font-mono text-xs text-stone-500 dark:text-stone-400"
      >
        <RouterLink to="/" class="hover:text-accent-700 dark:hover:text-accent-400">Beranda</RouterLink>
        <span aria-hidden="true" class="text-stone-300 dark:text-stone-600">/</span>
        <span class="text-stone-800 dark:text-stone-200" aria-current="page">{{ category.name }}</span>
      </nav>

      <div class="flex items-start gap-4">
        <span
          class="flex size-12 shrink-0 items-center justify-center rounded-md bg-stone-950 text-xl text-paper dark:bg-stone-100 dark:text-stone-950"
          aria-hidden="true"
        >
          <i :class="['bi', category.icon, 'leading-none']" />
        </span>
        <div>
          <h1 class="text-3xl leading-tight font-bold text-stone-950 sm:text-4xl dark:text-white">
            {{ category.name }}
          </h1>
          <p class="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-stone-600 dark:text-stone-400">
            {{ category.description }}
          </p>
        </div>
      </div>
    </header>

    <div
      v-if="categoryTools.length > 0"
      class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
    >
      <ToolCard v-for="tool in categoryTools" :key="tool.slug" :tool="tool" />
    </div>
    <div
      v-else
      class="flex flex-col items-center gap-4 rounded-lg border border-dashed border-stone-400 px-6 py-12 text-center dark:border-stone-700"
    >
      <p class="text-sm text-stone-600 dark:text-stone-400">
        Belum ada tool di kategori ini. Segera hadir!
      </p>
      <RouterLink
        to="/"
        class="inline-flex h-10 items-center rounded-md bg-stone-950 px-4 text-sm font-medium text-white transition-colors hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-accent-400"
      >
        Kembali ke Beranda
      </RouterLink>
    </div>
  </div>

  <div v-else class="flex flex-col items-start gap-3 py-12">
    <p class="font-mono text-sm text-accent-700 dark:text-accent-400">404</p>
    <h1 class="text-3xl font-bold text-stone-950 sm:text-4xl dark:text-white">
      Kategori tidak ditemukan
    </h1>
    <p class="max-w-md text-[15px] text-stone-600 dark:text-stone-400">
      Kategori yang kamu cari tidak tersedia di itools.
    </p>
    <RouterLink
      to="/"
      class="mt-3 inline-flex h-10 items-center gap-2 rounded-md bg-stone-950 px-4 text-sm font-medium text-white transition-colors hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:bg-stone-100 dark:text-stone-950 dark:hover:bg-accent-400"
    >
      <i class="bi bi-arrow-left leading-none" aria-hidden="true" />
      Kembali ke Beranda
    </RouterLink>
  </div>
</template>
