<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  buildQueryString,
  buildUrlFromParts,
  nextParamId,
  parseUrlInput,
  type ParsedUrlParts,
  type QueryParamItem,
} from '@/lib/urlParser'
import meta from './meta'

const SAMPLE_URL =
  'https://api.example.com:8443/v2/search?q=vue+3&category=developer&page=2&tag=tools&tag=free#results'

const rawInputId = useId()

const rawInput = ref(SAMPLE_URL)
const parseError = ref('')
const parts = ref<ParsedUrlParts>(parseUrlInput(SAMPLE_URL))

function syncFromRaw(value: string): void {
  rawInput.value = value
  parseError.value = ''
  try {
    parts.value = parseUrlInput(value)
  } catch (err: unknown) {
    parseError.value = err instanceof Error ? err.message : 'Invalid URL.'
  }
}

const builtUrl = computed(() => buildUrlFromParts(parts.value))
const builtQuery = computed(() => buildQueryString(parts.value.params))

const paramsJson = computed(() => {
  const record: Record<string, string | string[]> = {}
  for (const item of parts.value.params) {
    if (!item.enabled || !item.key) continue
    const existing = record[item.key]
    if (existing === undefined) {
      record[item.key] = item.value
    } else if (Array.isArray(existing)) {
      existing.push(item.value)
    } else {
      record[item.key] = [existing, item.value]
    }
  }
  return JSON.stringify(record, null, 2)
})

function addParam(): void {
  parts.value.params.push({ id: nextParamId(), key: '', value: '', enabled: true })
}

function removeParam(id: string): void {
  parts.value.params = parts.value.params.filter((item) => item.id !== id)
}

function loadSample(): void {
  syncFromRaw(SAMPLE_URL)
}

function clearAll(): void {
  rawInput.value = ''
  parseError.value = ''
  parts.value = parseUrlInput('')
}

function updateParam(item: QueryParamItem, field: 'key' | 'value', event: Event): void {
  item[field] = (event.target as HTMLInputElement).value
}
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <label :for="rawInputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
            Input URL or query string
          </label>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="rounded-md px-2.5 py-1 text-xs font-medium text-accent-700 hover:bg-accent-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400 dark:hover:bg-accent-950/50"
              @click="loadSample"
            >
              Load sample
            </button>
            <button
              type="button"
              :disabled="!rawInput && parts.params.length === 0"
              class="inline-flex h-7 items-center rounded-md border border-stone-300 bg-white px-2.5 text-xs font-medium text-stone-800 transition-colors enabled:hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:enabled:hover:border-stone-400"
              @click="clearAll"
            >
              Clear
            </button>
          </div>
        </div>

        <input
          :id="rawInputId"
          :value="rawInput"
          type="text"
          spellcheck="false"
          placeholder="https://example.com/path?foo=bar#section or ?foo=bar"
          class="w-full rounded-md border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:focus:border-accent-400"
          @input="syncFromRaw(($event.target as HTMLInputElement).value)"
        />
      </div>

      <div
        v-if="parseError"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ parseError }}
      </div>

      <template v-else>
        <div
          class="flex flex-col gap-2.5 rounded-md border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950/60"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Built URL
            </span>
            <div class="flex flex-wrap items-center gap-1.5">
              <CopyButton :text="builtUrl" label="Copy URL" />
              <CopyButton v-if="builtQuery" :text="`?${builtQuery}`" label="Copy query" />
              <CopyButton v-if="parts.params.length > 0" :text="paramsJson" label="Copy JSON" />
            </div>
          </div>
          <p class="break-all font-mono text-sm text-stone-950 dark:text-white">
            {{ builtUrl || '—' }}
          </p>
        </div>

        <section v-if="!parts.isQueryOnly" class="flex flex-col gap-3">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            URL components
          </h2>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label class="flex flex-col gap-1">
              <span class="text-xs font-medium text-stone-600 dark:text-stone-400">Protocol</span>
              <input
                v-model="parts.protocol"
                type="text"
                spellcheck="false"
                placeholder="https:"
                class="rounded-md border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-accent-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </label>
            <label class="flex flex-col gap-1 sm:col-span-2">
              <span class="text-xs font-medium text-stone-600 dark:text-stone-400">Host</span>
              <input
                v-model="parts.host"
                type="text"
                spellcheck="false"
                placeholder="example.com"
                class="rounded-md border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-accent-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </label>
            <label class="flex flex-col gap-1">
              <span class="text-xs font-medium text-stone-600 dark:text-stone-400">Port</span>
              <input
                v-model="parts.port"
                type="text"
                spellcheck="false"
                placeholder="Default"
                class="rounded-md border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-accent-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </label>
            <label class="flex flex-col gap-1">
              <span class="text-xs font-medium text-stone-600 dark:text-stone-400">Hash</span>
              <input
                v-model="parts.hash"
                type="text"
                spellcheck="false"
                placeholder="section"
                class="rounded-md border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-accent-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </label>
            <label class="flex flex-col gap-1 sm:col-span-2 lg:col-span-5">
              <span class="text-xs font-medium text-stone-600 dark:text-stone-400">Pathname</span>
              <input
                v-model="parts.pathname"
                type="text"
                spellcheck="false"
                placeholder="/path/to/resource"
                class="rounded-md border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-accent-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              />
            </label>
          </div>
        </section>

        <section class="flex flex-col gap-3 border-t border-stone-300/80 pt-5 dark:border-stone-800">
          <div class="flex items-center justify-between gap-2">
            <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Query parameters ({{ parts.params.length }})
            </h2>
            <button
              type="button"
              class="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent-600 px-3 text-xs font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              @click="addParam"
            >
              <i class="bi bi-plus-lg leading-none" aria-hidden="true" />
              <span>Add parameter</span>
            </button>
          </div>

          <div
            v-if="parts.params.length === 0"
            class="rounded-md border border-dashed border-stone-300 px-4 py-6 text-center text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400"
          >
            No query parameters. Click &ldquo;Add parameter&rdquo; to build a query string.
          </div>

          <div v-else class="flex flex-col gap-2">
            <div
              v-for="item in parts.params"
              :key="item.id"
              class="flex flex-wrap items-center gap-2 rounded-md border border-stone-200 p-2.5 sm:flex-nowrap dark:border-stone-800"
            >
              <input
                v-model="item.enabled"
                type="checkbox"
                :aria-label="`Toggle parameter ${item.key || 'unnamed'}`"
                class="size-4 shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              />
              <input
                :value="item.key"
                type="text"
                placeholder="Key"
                aria-label="Parameter key"
                spellcheck="false"
                class="min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs text-stone-900 focus:border-accent-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                @input="updateParam(item, 'key', $event)"
              />
              <input
                :value="item.value"
                type="text"
                placeholder="Value"
                aria-label="Parameter value"
                spellcheck="false"
                class="min-w-0 flex-[1.5] rounded-md border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs text-stone-900 focus:border-accent-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
                @input="updateParam(item, 'value', $event)"
              />
              <button
                type="button"
                aria-label="Remove parameter"
                class="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-stone-300 text-stone-500 transition-colors hover:border-rose-500 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:text-stone-400 dark:hover:border-rose-500 dark:hover:text-rose-400"
                @click="removeParam(item.id)"
              >
                <i class="bi bi-trash3 text-xs leading-none" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </template>
    </div>
  </ToolLayout>
</template>
