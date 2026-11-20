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
  <div class="flex flex-col gap-6">
    <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
      <RouterLink to="/" class="hover:text-indigo-600 dark:hover:text-indigo-400">Beranda</RouterLink>
      <span aria-hidden="true">/</span>
      <RouterLink
        v-if="category"
        :to="`/kategori/${category.id}`"
        class="hover:text-indigo-600 dark:hover:text-indigo-400"
      >
        {{ category.name }}
      </RouterLink>
      <span v-if="category" aria-hidden="true">/</span>
      <span class="font-medium text-slate-700 dark:text-slate-200">{{ meta.name }}</span>
    </nav>

    <section
      class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="flex items-start gap-3.5">
          <span
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-xl text-slate-700 dark:bg-slate-800 dark:text-slate-200"
            aria-hidden="true"
          >
            <i :class="['bi', meta.icon, 'leading-none']" />
          </span>
          <div>
            <h1 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {{ meta.name }}
            </h1>
            <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {{ meta.description }}
            </p>
            <div class="mt-3 flex flex-wrap items-center gap-2">
              <span
                v-if="meta.offline"
                class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                Offline — 100% di browser
              </span>
              <span
                v-if="meta.externalApi"
                class="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
              >
                API Eksternal: {{ meta.externalApi }}
              </span>
              <span
                v-if="meta.status === 'beta'"
                class="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
              >
                Beta
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          :aria-pressed="favorite"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          @click="toolsStore.toggleFavorite(meta.slug)"
        >
          <svg
            class="h-4 w-4"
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
          <span>{{ favorite ? 'Difavoritkan' : 'Favorit' }}</span>
        </button>
      </div>

      <div class="mt-6 border-t border-slate-100 pt-6 dark:border-slate-800">
        <slot />
      </div>
    </section>

    <section v-if="relatedTools.length > 0" class="flex flex-col gap-3">
      <h2 class="text-base font-semibold text-slate-900 dark:text-white">Tools terkait</h2>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ToolCard v-for="item in relatedTools" :key="item.slug" :tool="item" />
      </div>
    </section>
  </div>
</template>
