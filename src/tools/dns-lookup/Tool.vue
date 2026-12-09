<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  DNS_RECORD_TYPES,
  fetchDnsRecords,
  type DnsLookupResult,
  type DnsRecordType,
} from '@/lib/dnsLookup'
import meta from './meta'

const SAMPLE_DOMAINS = ['cloudflare.com', 'github.com', 'google.com'] as const

const domain = ref('')
const recordType = ref<DnsRecordType>('A')
const loading = ref(false)
const error = ref('')
const result = ref<DnsLookupResult | null>(null)
let controller: AbortController | null = null

const resultJson = computed(() => (result.value ? JSON.stringify(result.value, null, 2) : ''))

function formatTtl(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
}

async function lookup(targetDomain = domain.value, targetType = recordType.value): Promise<void> {
  controller?.abort()
  controller = new AbortController()

  loading.value = true
  error.value = ''

  try {
    result.value = await fetchDnsRecords(targetDomain, targetType, controller.signal)
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') return
    result.value = null
    error.value = err instanceof Error ? err.message : 'Failed to look up DNS records.'
  } finally {
    loading.value = false
  }
}

function handleSelectType(nextType: DnsRecordType): void {
  recordType.value = nextType
  if (domain.value.trim()) {
    void lookup(domain.value, nextType)
  }
}

function runSample(sample: string): void {
  domain.value = sample
  void lookup(sample, recordType.value)
}

onBeforeUnmount(() => {
  controller?.abort()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <form class="flex flex-col gap-2 sm:flex-row" @submit.prevent="lookup()">
        <input
          v-model="domain"
          type="text"
          placeholder="Enter a domain name (e.g. example.com)"
          aria-label="Domain name"
          spellcheck="false"
          class="flex-1 rounded-md border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-accent-400"
        />
        <button
          type="submit"
          :disabled="loading"
          class="rounded-md bg-accent-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {{ loading ? 'Looking up...' : 'Lookup DNS' }}
        </button>
      </form>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="DNS record type"
          class="inline-flex flex-wrap rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            v-for="type in DNS_RECORD_TYPES"
            :key="type"
            type="button"
            :aria-pressed="recordType === type"
            :class="[
              'rounded-md px-2.5 py-1 font-mono text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              recordType === type
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="handleSelectType(type)"
          >
            {{ type }}
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <span class="font-mono text-xs text-stone-500 dark:text-stone-400">Try:</span>
          <button
            v-for="sample in SAMPLE_DOMAINS"
            :key="sample"
            type="button"
            class="rounded-md border border-stone-300 bg-white px-2 py-1 font-mono text-xs text-stone-700 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300 dark:hover:border-stone-400"
            @click="runSample(sample)"
          >
            {{ sample }}
          </button>
        </div>
      </div>

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <div v-else-if="loading && !result" class="flex flex-col gap-2" aria-busy="true">
        <div
          v-for="index in 3"
          :key="index"
          class="h-14 animate-pulse rounded-md bg-stone-100 dark:bg-stone-800"
        />
      </div>

      <section v-else-if="result" class="flex flex-col gap-4 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2.5">
            <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              {{ result.domain }} &middot; {{ result.recordType }}
            </h2>
            <span
              :class="[
                'rounded-md px-2 py-0.5 font-mono text-[11px] font-medium',
                result.status === 0
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
              ]"
            >
              {{ result.statusName }}
            </span>
          </div>
          <CopyButton :text="resultJson" label="Copy JSON" />
        </div>

        <div
          v-if="result.answers.length === 0"
          class="rounded-md border border-dashed border-stone-300 px-4 py-8 text-center text-sm text-stone-600 dark:border-stone-700 dark:text-stone-400"
        >
          No {{ result.recordType }} records found for <span class="font-mono">{{ result.domain }}</span>.
        </div>

        <ul
          v-else
          class="divide-y divide-stone-200 rounded-md border border-stone-200 dark:divide-stone-800 dark:border-stone-800"
        >
          <li
            v-for="(answer, index) in result.answers"
            :key="`${answer.type}-${answer.data}-${index}`"
            class="flex flex-wrap items-start justify-between gap-3 p-3.5"
          >
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                  {{ answer.typeName }}
                </span>
                <span class="font-mono text-xs text-stone-500 dark:text-stone-400">
                  {{ answer.name }}
                </span>
                <span class="font-mono text-xs text-stone-400 dark:text-stone-500">
                  TTL {{ answer.ttl }}s ({{ formatTtl(answer.ttl) }})
                </span>
              </div>
              <p class="mt-1.5 break-all font-mono text-sm text-stone-900 dark:text-stone-100">
                {{ answer.data }}
              </p>
            </div>
            <CopyButton :text="answer.data" />
          </li>
        </ul>
      </section>
    </div>
  </ToolLayout>
</template>
