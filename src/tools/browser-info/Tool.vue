<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  collectBrowserInfo,
  detectFeatures,
  getHighEntropyInfo,
  type FeatureSupport,
  type HighEntropyInfo,
  type InfoSection,
} from '@/lib/browserInfo'
import { debounce } from '@/lib/debounce'
import meta from './meta'

const RESIZE_DELAY_MS = 150

const highEntropy = shallowRef<HighEntropyInfo | null>(null)
const sections = shallowRef<InfoSection[]>([])
const features = shallowRef<FeatureSupport[]>([])
const viewport = ref({ width: 0, height: 0 })

function refresh(): void {
  viewport.value = { width: window.innerWidth, height: window.innerHeight }
  sections.value = collectBrowserInfo(highEntropy.value, viewport.value)
}

const scheduleRefresh = debounce(refresh, RESIZE_DELAY_MS)

onMounted(async () => {
  refresh()
  features.value = detectFeatures()
  window.addEventListener('resize', scheduleRefresh)
  window.addEventListener('online', refresh)
  window.addEventListener('offline', refresh)

  highEntropy.value = await getHighEntropyInfo()
  if (highEntropy.value) refresh()
})

onBeforeUnmount(() => {
  scheduleRefresh.cancel()
  window.removeEventListener('resize', scheduleRefresh)
  window.removeEventListener('online', refresh)
  window.removeEventListener('offline', refresh)
})

const userAgent = computed(
  () => sections.value.find((section) => section.id === 'browser')?.items.find((item) => item.label === 'User agent')?.value ?? '',
)

const reportJson = computed(() => {
  const report: Record<string, Record<string, string | boolean>> = {}
  for (const section of sections.value) {
    report[section.title] = Object.fromEntries(section.items.map((item) => [item.label, item.value]))
  }
  report['Fitur'] = Object.fromEntries(features.value.map((feature) => [feature.name, feature.supported]))
  return JSON.stringify(report, null, 2)
})

const supportedCount = computed(() => features.value.filter((feature) => feature.supported).length)
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-8">
      <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            User agent
          </h2>
          <div class="flex items-center gap-1.5">
            <CopyButton :text="userAgent" />
            <CopyButton :text="reportJson" label="Salin semua (JSON)" />
          </div>
        </div>
        <p class="rounded-md border border-stone-200 bg-stone-50 p-3.5 font-mono text-[13px] leading-relaxed break-all text-stone-900 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-100">
          {{ userAgent || 'Memuat...' }}
        </p>
        <p class="text-xs text-stone-500 dark:text-stone-400">
          Semua informasi dibaca langsung dari browser kamu dan tidak dikirim ke server mana pun.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-2">
        <section v-for="section in sections" :key="section.id" class="flex flex-col gap-2">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            {{ section.title }}
          </h2>
          <dl class="divide-y divide-stone-300/80 dark:divide-stone-800">
            <div
              v-for="item in section.items.filter((entry) => entry.label !== 'User agent')"
              :key="item.label"
              class="flex items-baseline justify-between gap-4 py-2"
            >
              <dt class="shrink-0 text-sm text-stone-600 dark:text-stone-400">{{ item.label }}</dt>
              <dd class="min-w-0 text-right font-mono text-sm break-words text-stone-900 dark:text-stone-100">{{ item.value }}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section v-if="features.length" class="flex flex-col gap-3 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <div class="flex items-baseline gap-3">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Fitur yang didukung
          </h2>
          <span class="font-mono text-xs text-stone-500 dark:text-stone-400">{{ supportedCount }} / {{ features.length }}</span>
        </div>
        <ul class="grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          <li
            v-for="feature in features"
            :key="feature.name"
            class="flex items-center justify-between gap-3 border-b border-stone-300/80 py-2 dark:border-stone-800"
          >
            <span class="text-sm text-stone-700 dark:text-stone-300">{{ feature.name }}</span>
            <span
              :class="[
                'inline-flex items-center gap-1 font-mono text-xs font-medium',
                feature.supported ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-400 dark:text-stone-500',
              ]"
            >
              <i :class="['bi leading-none', feature.supported ? 'bi-check-circle-fill' : 'bi-dash-circle']" aria-hidden="true" />
              {{ feature.supported ? 'Didukung' : 'Tidak' }}
            </span>
          </li>
        </ul>
      </section>
    </div>
  </ToolLayout>
</template>
