<script setup lang="ts">
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import FileDrop from '@/components/ui/FileDrop.vue'
import { debounce } from '@/lib/debounce'
import { ACCEPTED_INPUT_TYPES, validateInputFile } from '@/lib/imageCompress'
import { loadHtmlImage } from '@/lib/imageTransform'
import { generateFaviconPack, type FaviconPackResult } from '@/lib/favicon'
import meta from './meta'

const paddingId = useId()
const radiusId = useId()
const transparentId = useId()
const bgColorId = useId()

const loadedImage = ref<HTMLImageElement | null>(null)
const paddingPercent = ref(0)
const borderRadiusPercent = ref(0)
const transparentBackground = ref(true)
const backgroundColor = ref('#ffffff')
const pack = ref<FaviconPackResult | null>(null)
const loading = ref(false)
const error = ref('')

let requestCounter = 0

function revokePack(current: FaviconPackResult | null): void {
  if (!current) return
  URL.revokeObjectURL(current.icoUrl)
  for (const variant of current.variants) {
    URL.revokeObjectURL(variant.url)
    if (variant.icoUrl) URL.revokeObjectURL(variant.icoUrl)
  }
}

async function rebuildPack(): Promise<void> {
  const img = loadedImage.value
  if (!img) return

  const token = ++requestCounter
  loading.value = true
  error.value = ''

  try {
    const nextPack = await generateFaviconPack(img, {
      paddingPercent: paddingPercent.value,
      borderRadiusPercent: borderRadiusPercent.value,
      transparentBackground: transparentBackground.value,
      backgroundColor: backgroundColor.value,
    })

    if (token !== requestCounter) {
      revokePack(nextPack)
      return
    }

    revokePack(pack.value)
    pack.value = nextPack
  } catch (err: unknown) {
    if (token === requestCounter) {
      error.value = err instanceof Error ? err.message : 'Failed to generate favicons.'
    }
  } finally {
    if (token === requestCounter) loading.value = false
  }
}

const scheduleRebuild = debounce(() => void rebuildPack(), 150)

function reset(): void {
  requestCounter += 1
  scheduleRebuild.cancel()
  loadedImage.value = null
  revokePack(pack.value)
  pack.value = null
  loading.value = false
  error.value = ''
}

async function handleFileSelect(selected: File): Promise<void> {
  reset()
  const validationError = validateInputFile(selected)
  if (validationError) {
    error.value = validationError
    return
  }

  try {
    loadedImage.value = await loadHtmlImage(selected)
    void rebuildPack()
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Could not read image.'
  }
}

function downloadAll(): void {
  const current = pack.value
  if (!current) return

  const downloads = [
    { url: current.icoUrl, filename: 'favicon.ico' },
    ...current.variants.map((variant) => ({ url: variant.url, filename: variant.filename })),
  ]

  downloads.forEach((item, index) => {
    setTimeout(() => {
      const link = document.createElement('a')
      link.href = item.url
      link.download = item.filename
      link.click()
    }, index * 150)
  })
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

watch([paddingPercent, borderRadiusPercent, transparentBackground, backgroundColor], () => {
  if (loadedImage.value) scheduleRebuild()
})

onBeforeUnmount(() => {
  scheduleRebuild.cancel()
  revokePack(pack.value)
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <FileDrop
        :accept="ACCEPTED_INPUT_TYPES.join(',')"
        label="Drag and drop a square logo or image here, or click to browse"
        hint="PNG, SVG-exported PNG, JPEG, or WebP. Recommended at least 512×512 px."
        @select="handleFileSelect"
        @clear="reset"
      />

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div class="flex flex-col gap-2">
          <div class="flex items-baseline justify-between gap-2">
            <label :for="paddingId" class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Padding
            </label>
            <span class="font-mono text-xs tabular-nums text-stone-900 dark:text-stone-100">
              {{ paddingPercent }}%
            </span>
          </div>
          <input
            :id="paddingId"
            v-model.number="paddingPercent"
            type="range"
            min="0"
            max="25"
            step="1"
            class="w-full cursor-pointer"
          />
        </div>

        <div class="flex flex-col gap-2">
          <div class="flex items-baseline justify-between gap-2">
            <label :for="radiusId" class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Corner radius
            </label>
            <span class="font-mono text-xs tabular-nums text-stone-900 dark:text-stone-100">
              {{ borderRadiusPercent }}%
            </span>
          </div>
          <input
            :id="radiusId"
            v-model.number="borderRadiusPercent"
            type="range"
            min="0"
            max="50"
            step="1"
            class="w-full cursor-pointer"
          />
        </div>

        <div class="flex flex-col gap-2">
          <span class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Background
          </span>
          <div class="flex flex-wrap items-center gap-3">
            <label :for="transparentId" class="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-200">
              <input
                :id="transparentId"
                v-model="transparentBackground"
                type="checkbox"
                class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              />
              <span>Transparent</span>
            </label>
            <input
              v-if="!transparentBackground"
              :id="bgColorId"
              v-model="backgroundColor"
              type="color"
              aria-label="Background color"
              class="h-8 w-10 cursor-pointer rounded-md border border-stone-300 bg-white p-0.5 dark:border-stone-700 dark:bg-stone-900"
            />
          </div>
        </div>
      </div>

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <p v-if="loading" class="text-sm text-stone-500 dark:text-stone-400" aria-live="polite">
        Generating favicon sizes...
      </p>

      <section v-if="pack" class="flex flex-col gap-5 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Generated favicons
          </h2>
          <div class="flex flex-wrap items-center gap-2">
            <a
              :href="pack.icoUrl"
              download="favicon.ico"
              class="inline-flex h-9 items-center gap-2 rounded-md bg-accent-600 px-3.5 text-xs font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            >
              <i class="bi bi-download leading-none" aria-hidden="true" />
              <span>Download favicon.ico ({{ formatBytes(pack.icoBlob.size) }})</span>
            </a>
            <button
              type="button"
              class="inline-flex h-9 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3.5 text-xs font-medium text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400"
              @click="downloadAll"
            >
              <i class="bi bi-files leading-none" aria-hidden="true" />
              <span>Download all ({{ pack.variants.length + 1 }})</span>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div
            class="flex items-center justify-between gap-3 rounded-md border border-accent-300 bg-accent-50/60 p-3.5 sm:col-span-2 lg:col-span-3 dark:border-accent-800 dark:bg-accent-950/30"
          >
            <div class="flex min-w-0 items-center gap-3">
              <div
                class="flex size-12 shrink-0 items-center justify-center rounded-md border border-accent-200 bg-white p-1.5 dark:border-accent-900 dark:bg-stone-900"
              >
                <img
                  :src="pack.variants[2]?.url ?? pack.icoUrl"
                  alt="favicon.ico preview"
                  class="max-h-full max-w-full object-contain"
                />
              </div>
              <div class="min-w-0">
                <p class="truncate font-mono text-sm font-semibold text-stone-950 dark:text-white">
                  favicon.ico
                </p>
                <p class="truncate text-xs text-stone-600 dark:text-stone-400">
                  Multi-size ICO bundle (16×16, 32×32, 48×48) &middot; {{ formatBytes(pack.icoBlob.size) }}
                </p>
              </div>
            </div>
            <a
              :href="pack.icoUrl"
              download="favicon.ico"
              class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-accent-600 px-3 text-xs font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            >
              <i class="bi bi-download leading-none" aria-hidden="true" />
              <span>.ICO</span>
            </a>
          </div>

          <div
            v-for="variant in pack.variants"
            :key="variant.filename"
            class="flex items-center justify-between gap-3 rounded-md border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60"
          >
            <div class="flex min-w-0 items-center gap-3">
              <div
                class="flex size-12 shrink-0 items-center justify-center rounded-md border border-stone-200 bg-white p-1.5 dark:border-stone-800 dark:bg-stone-900"
              >
                <img
                  :src="variant.url"
                  :alt="`${variant.size}×${variant.size} preview`"
                  class="max-h-full max-w-full object-contain"
                />
              </div>
              <div class="min-w-0">
                <p class="truncate font-mono text-xs font-semibold text-stone-900 dark:text-stone-100">
                  {{ variant.size }} &times; {{ variant.size }}
                </p>
                <p class="truncate text-xs text-stone-500 dark:text-stone-400">
                  {{ variant.purpose }}
                </p>
                <p class="font-mono text-[11px] text-stone-400 dark:text-stone-500">
                  {{ formatBytes(variant.blob.size) }}
                </p>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-1.5">
              <a
                :href="variant.url"
                :download="variant.filename"
                :aria-label="`Download ${variant.filename}`"
                class="inline-flex h-7 items-center gap-1 rounded-md border border-stone-300 bg-white px-2 font-mono text-[11px] font-medium text-stone-700 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400"
              >
                <i class="bi bi-download leading-none" aria-hidden="true" />
                <span>PNG</span>
              </a>
              <a
                v-if="variant.icoUrl && variant.icoFilename"
                :href="variant.icoUrl"
                :download="variant.icoFilename"
                :aria-label="`Download ${variant.icoFilename}`"
                class="inline-flex h-7 items-center gap-1 rounded-md border border-accent-300 bg-accent-50 px-2 font-mono text-[11px] font-semibold text-accent-800 transition-colors hover:border-accent-500 hover:bg-accent-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-accent-800 dark:bg-accent-950/60 dark:text-accent-300 dark:hover:border-accent-600"
              >
                <i class="bi bi-download leading-none" aria-hidden="true" />
                <span>ICO</span>
              </a>
            </div>
          </div>
        </div>

        <CodeArea
          :model-value="pack.htmlSnippet"
          label="HTML Head Tags"
          :rows="4"
          readonly
        />
      </section>
    </div>
  </ToolLayout>
</template>
