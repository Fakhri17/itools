<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import { fetchIpInfo, type IpLookupResult } from '@/lib/ipLookup'
import meta from './meta'

const query = ref('')
const loading = ref(false)
const error = ref('')
const result = ref<IpLookupResult | null>(null)
let controller: AbortController | null = null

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
    error.value = err instanceof Error ? err.message : 'Terjadi kesalahan saat memeriksa IP.'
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
      <div
        class="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300"
      >
        Tool ini mengirim permintaan ke API pihak ketiga <strong>ipwho.is</strong> untuk
        mendapatkan informasi geolokasi dan ISP.
      </div>

      <form class="flex flex-col gap-2 sm:flex-row" @submit.prevent="handleSubmit">
        <input
          v-model="query"
          type="text"
          placeholder="Masukkan alamat IP (kosongkan untuk IP kamu sendiri)"
          aria-label="Alamat IP"
          class="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
        />
        <div class="flex gap-2">
          <button
            type="submit"
            :disabled="loading"
            class="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
          >
            {{ loading ? 'Memeriksa...' : 'Cek IP' }}
          </button>
          <button
            type="button"
            :disabled="loading"
            class="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            @click="handleCheckMyIp"
          >
            IP Saya
          </button>
        </div>
      </form>

      <div
        v-if="error"
        role="alert"
        class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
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
          class="h-18 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
        />
      </div>

      <div v-else-if="result" class="flex flex-col gap-4">
        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60"
        >
          <div>
            <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Alamat IP</p>
            <p class="mt-0.5 font-mono text-2xl font-bold text-slate-900 dark:text-white">
              {{ result.ip }}
            </p>
          </div>
          <CopyButton :text="result.ip" label="Salin IP" size="md" />
        </div>

        <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <dt class="text-xs text-slate-500 dark:text-slate-400">Negara</dt>
            <dd class="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
              {{ result.country }}
              <span v-if="result.countryCode" class="text-xs text-slate-500">
                ({{ result.countryCode }})
              </span>
            </dd>
          </div>
          <div class="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <dt class="text-xs text-slate-500 dark:text-slate-400">Kota / Wilayah</dt>
            <dd class="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
              {{ result.city }}<span v-if="result.region !== '-'">, {{ result.region }}</span>
            </dd>
          </div>
          <div class="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <dt class="text-xs text-slate-500 dark:text-slate-400">ISP</dt>
            <dd class="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
              {{ result.isp }}
            </dd>
          </div>
          <div class="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <dt class="text-xs text-slate-500 dark:text-slate-400">Zona Waktu</dt>
            <dd class="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
              {{ result.timezone }}
              <span v-if="result.timezoneUtc" class="text-xs text-slate-500">
                (UTC{{ result.timezoneUtc }})
              </span>
            </dd>
          </div>
          <div class="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <dt class="text-xs text-slate-500 dark:text-slate-400">Organisasi / ASN</dt>
            <dd class="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
              {{ result.org }}
              <span v-if="result.asn !== null" class="text-xs text-slate-500">
                (AS{{ result.asn }})
              </span>
            </dd>
          </div>
          <div class="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <dt class="text-xs text-slate-500 dark:text-slate-400">Tipe / Koordinat</dt>
            <dd class="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
              {{ result.type }}
              <span
                v-if="result.latitude !== null && result.longitude !== null"
                class="text-xs text-slate-500"
              >
                ({{ result.latitude.toFixed(4) }}, {{ result.longitude.toFixed(4) }})
              </span>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  </ToolLayout>
</template>
