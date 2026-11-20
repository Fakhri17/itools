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
  <div v-if="category" class="flex flex-col gap-6">
    <nav aria-label="Breadcrumb" class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
      <RouterLink to="/" class="hover:text-indigo-600 dark:hover:text-indigo-400">Beranda</RouterLink>
      <span aria-hidden="true">/</span>
      <span class="font-medium text-slate-700 dark:text-slate-200">{{ category.name }}</span>
    </nav>

    <section
      class="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="flex items-center gap-3">
        <span
          class="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          aria-hidden="true"
        >
          <i :class="['bi', category.icon, 'leading-none']" />
        </span>
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white">{{ category.name }}</h1>
          <p class="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {{ category.description }}
          </p>
        </div>
      </div>
    </section>

    <div v-if="categoryTools.length > 0" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <ToolCard v-for="tool in categoryTools" :key="tool.slug" :tool="tool" />
    </div>
    <div
      v-else
      class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900"
    >
      <p class="text-sm text-slate-600 dark:text-slate-400">
        Belum ada tool di kategori ini. Segera hadir!
      </p>
      <RouterLink
        to="/"
        class="mt-4 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
      >
        Kembali ke Beranda
      </RouterLink>
    </div>
  </div>

  <div
    v-else
    class="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900"
  >
    <p class="text-4xl font-bold text-slate-300 dark:text-slate-700">404</p>
    <h1 class="mt-2 text-xl font-bold text-slate-900 dark:text-white">Kategori tidak ditemukan</h1>
    <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
      Kategori yang kamu cari tidak tersedia di itools.
    </p>
    <RouterLink
      to="/"
      class="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
    >
      Kembali ke Beranda
    </RouterLink>
  </div>
</template>
