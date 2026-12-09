<script setup lang="ts">
import { computed, ref } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  STATUS_CATEGORIES,
  filterHttpStatusCodes,
  type StatusCategory,
} from '@/lib/httpStatusCodes'
import meta from './meta'

const query = ref('')
const selectedCategory = ref<StatusCategory | 'all'>('all')

const filtered = computed(() => filterHttpStatusCodes(query.value, selectedCategory.value))

const BADGE_CLASSES: Record<StatusCategory, string> = {
  '1xx': 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
  '2xx': 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  '3xx': 'bg-accent-50 text-accent-800 dark:bg-accent-950/60 dark:text-accent-300',
  '4xx': 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  '5xx': 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
}
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div class="relative flex-1">
          <i
            class="bi bi-search pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm leading-none text-stone-400"
            aria-hidden="true"
          />
          <input
            v-model="query"
            type="search"
            placeholder="Search by code (429) or keyword (redirect, rate limit, auth)..."
            aria-label="Search HTTP status codes"
            class="h-10 w-full rounded-md border border-stone-300 bg-white pr-3 pl-9 text-sm text-stone-900 placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-accent-400"
          />
        </div>
        <span class="font-mono text-xs tabular-nums text-stone-500 dark:text-stone-400">
          {{ filtered.length }} {{ filtered.length === 1 ? 'code' : 'codes' }}
        </span>
      </div>

      <div
        role="group"
        aria-label="Filter by status class"
        class="inline-flex w-fit flex-wrap rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
      >
        <button
          v-for="cat in STATUS_CATEGORIES"
          :key="cat.id"
          type="button"
          :aria-pressed="selectedCategory === cat.id"
          :class="[
            'rounded-md px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
            selectedCategory === cat.id
              ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
              : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
          ]"
          @click="selectedCategory = cat.id"
        >
          {{ cat.label }}
        </button>
      </div>

      <div
        v-if="filtered.length === 0"
        class="rounded-md border border-dashed border-stone-300 px-4 py-10 text-center text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400"
      >
        No HTTP status codes match your search.
      </div>

      <ul v-else class="divide-y divide-stone-200 rounded-md border border-stone-200 dark:divide-stone-800 dark:border-stone-800">
        <li
          v-for="item in filtered"
          :key="item.code"
          class="flex flex-wrap items-start justify-between gap-3 p-4"
        >
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2.5">
              <span
                :class="[
                  'inline-flex rounded-md px-2 py-0.5 font-mono text-sm font-bold tabular-nums',
                  BADGE_CLASSES[item.category],
                ]"
              >
                {{ item.code }}
              </span>
              <h2 class="text-base font-semibold text-stone-950 dark:text-white">
                {{ item.name }}
              </h2>
            </div>
            <p class="mt-1.5 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
              {{ item.summary }}
            </p>
            <p class="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Common use: {{ item.usage }}
            </p>
          </div>
          <CopyButton :text="`${item.code} ${item.name}`" />
        </li>
      </ul>
    </div>
  </ToolLayout>
</template>
