<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import FileDrop from '@/components/ui/FileDrop.vue'
import { extractExifMetadata, stripJpegMetadata, type ExifParseResult, type ExifTagEntry } from '@/lib/exif'
import { ACCEPTED_INPUT_TYPES, buildOutputName, validateInputFile } from '@/lib/imageCompress'
import { loadHtmlImage } from '@/lib/imageTransform'
import meta from './meta'

const file = ref<File | null>(null)
const fileBuffer = ref<ArrayBuffer | null>(null)
const previewUrl = ref('')
const dimensions = ref<{ width: number; height: number } | null>(null)
const exif = ref<ExifParseResult | null>(null)
const stripping = ref(false)
const stripped = ref<{ url: string; downloadName: string; size: number; lossless: boolean } | null>(null)
const error = ref('')

function revokeUrls(): void {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = ''
  }
  if (stripped.value) {
    URL.revokeObjectURL(stripped.value.url)
    stripped.value = null
  }
}

function reset(): void {
  revokeUrls()
  file.value = null
  fileBuffer.value = null
  dimensions.value = null
  exif.value = null
  stripping.value = false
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
    const buffer = await selected.arrayBuffer()
    const img = await loadHtmlImage(selected)
    file.value = selected
    fileBuffer.value = buffer
    dimensions.value = { width: img.naturalWidth, height: img.naturalHeight }
    previewUrl.value = URL.createObjectURL(selected)
    exif.value = extractExifMetadata(buffer)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Failed to inspect the image.'
  }
}

async function handleStripMetadata(): Promise<void> {
  const current = file.value
  const buffer = fileBuffer.value
  if (!current || !buffer) return

  stripping.value = true
  error.value = ''

  try {
    let cleanBlob: Blob
    let lossless = false

    if (exif.value?.isJpeg) {
      const strippedBytes = stripJpegMetadata(buffer)
      cleanBlob = new Blob([strippedBytes], { type: 'image/jpeg' })
      lossless = true
    } else {
      const img = await loadHtmlImage(current)
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 2D context is not available.')
      ctx.drawImage(img, 0, 0)
      const mime = current.type === 'image/webp' ? 'image/webp' : 'image/png'
      cleanBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Failed to encode clean image.'))),
          mime,
          mime === 'image/png' ? undefined : 0.95,
        )
      })
    }

    if (stripped.value) URL.revokeObjectURL(stripped.value.url)
    stripped.value = {
      url: URL.createObjectURL(cleanBlob),
      downloadName: buildOutputName(current.name, cleanBlob.type, 'clean'),
      size: cleanBlob.size,
      lossless,
    }
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Failed to strip metadata.'
  } finally {
    stripping.value = false
  }
}

const groupedEntries = computed(() => {
  const entries = exif.value?.entries ?? []
  const order: Array<ExifTagEntry['group']> = ['Camera', 'Capture', 'Image', 'GPS']
  return order
    .map((group) => ({ group, items: entries.filter((item) => item.group === group) }))
    .filter((section) => section.items.length > 0)
})

const gpsLinks = computed(() => {
  const gps = exif.value?.gps
  if (!gps) return null
  const lat = gps.latitude
  const lon = gps.longitude
  return {
    text: `${lat.toFixed(6)}, ${lon.toFixed(6)}`,
    osm: `https://www.openstreetmap.org/?mlat=${encodeURIComponent(String(lat))}&mlon=${encodeURIComponent(String(lon))}#map=15/${encodeURIComponent(String(lat))}/${encodeURIComponent(String(lon))}`,
    google: `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lon}`)}`,
  }
})

const metadataJson = computed(() => {
  if (!file.value || !exif.value) return ''
  return JSON.stringify(
    {
      file: {
        name: file.value.name,
        type: file.value.type,
        size: file.value.size,
        dimensions: dimensions.value,
      },
      hasExif: exif.value.hasExif,
      gps: exif.value.gps,
      tags: Object.fromEntries(exif.value.entries.map((entry) => [entry.label, entry.value])),
    },
    null,
    2,
  )
})

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

onBeforeUnmount(() => {
  revokeUrls()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <FileDrop
        :accept="ACCEPTED_INPUT_TYPES.join(',')"
        label="Drag and drop a photo here, or click to browse"
        hint="Inspects JPEG EXIF & GPS tags locally. Supports lossless metadata stripping for JPEG and clean export for PNG/WebP."
        @select="handleFileSelect"
        @clear="reset"
      />

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <section v-if="file && exif" class="flex flex-col gap-5 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <div class="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,14rem)_1fr]">
          <div class="flex items-center justify-center rounded-md border border-stone-200 bg-stone-100 p-3 dark:border-stone-800 dark:bg-stone-950">
            <img :src="previewUrl" alt="Selected photo preview" class="max-h-48 w-auto max-w-full object-contain" />
          </div>

          <div class="flex flex-col justify-between gap-4">
            <div class="flex flex-col gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  :class="[
                    'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-xs font-medium',
                    exif.hasExif
                      ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
                  ]"
                >
                  <i :class="['bi leading-none', exif.hasExif ? 'bi-info-circle' : 'bi-shield-check']" aria-hidden="true" />
                  <span>{{ exif.hasExif ? `${exif.entries.length} EXIF tags found` : 'No EXIF metadata detected' }}</span>
                </span>
                <span
                  v-if="exif.gps"
                  class="inline-flex items-center gap-1.5 rounded-md bg-rose-50 px-2.5 py-1 font-mono text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                >
                  <i class="bi bi-geo-alt leading-none" aria-hidden="true" />
                  <span>GPS location embedded</span>
                </span>
              </div>

              <p class="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
                {{ file.name }} &middot; {{ formatBytes(file.size) }}
                <template v-if="dimensions">
                  &middot; {{ dimensions.width.toLocaleString('en-US') }} &times; {{ dimensions.height.toLocaleString('en-US') }} px
                </template>
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                :disabled="stripping"
                class="inline-flex h-9 items-center gap-2 rounded-md bg-accent-600 px-4 text-xs font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:opacity-60"
                @click="handleStripMetadata"
              >
                <i class="bi bi-shield-x leading-none" aria-hidden="true" />
                <span>{{ stripping ? 'Stripping...' : 'Strip metadata' }}</span>
              </button>
              <CopyButton :text="metadataJson" label="Copy JSON" size="md" />
            </div>
          </div>
        </div>

        <div
          v-if="stripped"
          class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40"
        >
          <div class="text-sm text-emerald-900 dark:text-emerald-200">
            <p class="font-semibold">Metadata removed ({{ stripped.lossless ? 'lossless JPEG strip' : 'clean re-export' }})</p>
            <p class="mt-0.5 font-mono text-xs text-emerald-800 dark:text-emerald-300">
              {{ formatBytes(file.size) }} &rarr; {{ formatBytes(stripped.size) }}
              <template v-if="file.size > stripped.size">
                (removed {{ formatBytes(file.size - stripped.size) }})
              </template>
            </p>
          </div>
          <a
            :href="stripped.url"
            :download="stripped.downloadName"
            class="inline-flex h-9 items-center gap-2 rounded-md bg-accent-600 px-3.5 text-xs font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
          >
            <i class="bi bi-download leading-none" aria-hidden="true" />
            <span>Download {{ stripped.downloadName }}</span>
          </a>
        </div>

        <div
          v-if="gpsLinks"
          class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm dark:border-rose-900 dark:bg-rose-950/40"
        >
          <div>
            <p class="font-semibold text-rose-800 dark:text-rose-300">Embedded GPS location</p>
            <p class="font-mono text-xs text-rose-700 dark:text-rose-400">{{ gpsLinks.text }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-3 text-xs">
            <a
              :href="gpsLinks.osm"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 font-medium text-rose-800 underline underline-offset-2 hover:text-rose-950 dark:text-rose-300"
            >
              <span>OpenStreetMap</span>
              <i class="bi bi-box-arrow-up-right text-[11px] leading-none" aria-hidden="true" />
            </a>
            <a
              :href="gpsLinks.google"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 font-medium text-rose-800 underline underline-offset-2 hover:text-rose-950 dark:text-rose-300"
            >
              <span>Google Maps</span>
              <i class="bi bi-box-arrow-up-right text-[11px] leading-none" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div v-if="groupedEntries.length > 0" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div
            v-for="section in groupedEntries"
            :key="section.group"
            class="rounded-md border border-stone-200 p-4 dark:border-stone-800"
          >
            <h3 class="mb-3 font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              {{ section.group }}
            </h3>
            <dl class="divide-y divide-stone-200 dark:divide-stone-800">
              <div
                v-for="item in section.items"
                :key="item.label"
                class="flex items-baseline justify-between gap-3 py-2 text-xs"
              >
                <dt class="text-stone-500 dark:text-stone-400">{{ item.label }}</dt>
                <dd class="text-right font-mono font-medium text-stone-900 dark:text-stone-100">
                  {{ item.value }}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  </ToolLayout>
</template>
