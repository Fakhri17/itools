<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import { fetchIpInfo, type IpLookupResult } from '@/lib/ipLookup'
import meta from './meta'

const query = ref('')
const loading = ref(false)
const error = ref('')
const result = ref<IpLookupResult | null>(null)
let controller: AbortController | null = null

const resultJson = computed(() => (result.value ? JSON.stringify(result.value, null, 2) : ''))

const coordinates = computed(() => {
  const current = result.value
  if (!current || current.latitude === null || current.longitude === null) return null
  const lat = current.latitude
  const lon = current.longitude
  return {
    text: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
    osmUrl: `https://www.openstreetmap.org/?mlat=${encodeURIComponent(String(lat))}&mlon=${encodeURIComponent(String(lon))}#map=12/${encodeURIComponent(String(lat))}/${encodeURIComponent(String(lon))}`,
    googleMapsUrl: `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lon}`)}`,
  }
})

async function lookup(targetIp?: string): Promise<void> {
  controller?.abort()
  controller = new AbortController()

  loading.value = true
  error.value = ''

  try {
    result.value = await fetchIpInfo(targetIp, controller.signal)
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return
    }
    result.value = null
    error.value = err instanceof Error ? err.message : 'Something went wrong while checking the IP.'
  } finally {
    loading.value = false
  }
}

function handleSubmit(): void {
  void lookup(query.value)
}

function handleCheckMyIp(): void {
  query.value = ''
  void lookup()
}

onMounted(() => {
  void lookup()
})

onBeforeUnmount(() => {
  controller?.abort()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <form class="flex flex-col gap-2 sm:flex-row" @submit.prevent="handleSubmit">
        <input
          v-model="query"
          type="text"
          placeholder="Enter an IP address (leave empty for your own IP)"
          aria-label="IP address"
          class="flex-1 rounded-md border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-500"
        />
        <div class="flex gap-2">
          <button
            type="submit"
            :disabled="loading"
            class="flex-1 rounded-md bg-accent-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
          >
            {{ loading ? 'Checking...' : 'Check IP' }}
          </button>
          <button
            type="button"
            :disabled="loading"
            class="rounded-md border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            @click="handleCheckMyIp"
          >
            My IP
          </button>
        </div>
      </form>

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <div
        v-else-if="loading && !result"
        class="grid grid-cols-1 gap-3 sm:grid-cols-2"
        aria-busy="true"
      >
        <div
          v-for="index in 6"
          :key="index"
          class="h-18 animate-pulse rounded-md bg-stone-100 dark:bg-stone-800"
        />
      </div>

      <div v-else-if="result" class="flex flex-col gap-4">
        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950/60"
        >
          <div>
            <p class="text-xs font-medium text-stone-500 dark:text-stone-400">IP Address</p>
            <p class="mt-0.5 font-mono text-2xl font-bold text-stone-900 dark:text-white">
              {{ result.ip }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <CopyButton :text="result.ip" label="Copy IP" size="md" />
            <CopyButton :text="resultJson" label="Copy JSON" size="md" />
          </div>
        </div>

        <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="rounded-md border border-stone-200 p-3.5 dark:border-stone-800">
            <dt class="text-xs text-stone-500 dark:text-stone-400">Country</dt>
            <dd class="mt-1 text-sm font-medium text-stone-900 dark:text-stone-100">
              {{ result.country }}
              <span v-if="result.countryCode" class="text-xs text-stone-500">
                ({{ result.countryCode }})
              </span>
            </dd>
          </div>
          <div class="rounded-md border border-stone-200 p-3.5 dark:border-stone-800">
            <dt class="text-xs text-stone-500 dark:text-stone-400">City / Region</dt>
            <dd class="mt-1 text-sm font-medium text-stone-900 dark:text-stone-100">
              {{ result.city }}<span v-if="result.region !== '-'">, {{ result.region }}</span>
            </dd>
          </div>
          <div class="rounded-md border border-stone-200 p-3.5 dark:border-stone-800">
            <dt class="text-xs text-stone-500 dark:text-stone-400">ISP</dt>
            <dd class="mt-1 text-sm font-medium text-stone-900 dark:text-stone-100">
              {{ result.isp }}
            </dd>
          </div>
          <div class="rounded-md border border-stone-200 p-3.5 dark:border-stone-800">
            <dt class="text-xs text-stone-500 dark:text-stone-400">Time Zone</dt>
            <dd class="mt-1 text-sm font-medium text-stone-900 dark:text-stone-100">
              {{ result.timezone }}
              <span v-if="result.timezoneUtc" class="text-xs text-stone-500">
                (UTC{{ result.timezoneUtc }})
              </span>
            </dd>
          </div>
          <div class="rounded-md border border-stone-200 p-3.5 dark:border-stone-800">
            <dt class="text-xs text-stone-500 dark:text-stone-400">Organization / ASN</dt>
            <dd class="mt-1 text-sm font-medium text-stone-900 dark:text-stone-100">
              {{ result.org }}
              <span v-if="result.asn !== null" class="text-xs text-stone-500">
                (AS{{ result.asn }})
              </span>
            </dd>
          </div>
          <div class="rounded-md border border-stone-200 p-3.5 dark:border-stone-800">
            <div class="flex items-start justify-between gap-2">
              <dt class="text-xs text-stone-500 dark:text-stone-400">Type / Coordinates</dt>
              <CopyButton v-if="coordinates" :text="coordinates.text" label="Copy" />
            </div>
            <dd class="mt-1 text-sm font-medium text-stone-900 dark:text-stone-100">
              {{ result.type }}
              <span v-if="coordinates" class="font-mono text-xs text-stone-500 dark:text-stone-400">
                ({{ coordinates.text }})
              </span>
            </dd>
            <dd v-if="coordinates" class="mt-2 flex flex-wrap items-center gap-3 text-xs">
              <a
                :href="coordinates.osmUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 font-medium text-accent-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400"
              >
                <span>OpenStreetMap</span>
                <i class="bi bi-box-arrow-up-right text-[11px] leading-none" aria-hidden="true" />
              </a>
              <a
                :href="coordinates.googleMapsUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 font-medium text-accent-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400"
              >
                <span>Google Maps</span>
                <i class="bi bi-box-arrow-up-right text-[11px] leading-none" aria-hidden="true" />
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  </ToolLayout>
</template>
