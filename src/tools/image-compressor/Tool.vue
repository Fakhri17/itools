<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import FileDrop from '@/components/ui/FileDrop.vue'
import { debounce } from '@/lib/debounce'
import {
  ACCEPTED_INPUT_TYPES,
  OUTPUT_FORMATS,
  buildOutputName,
  canEncodeOffscreen,
  compressImage,
  validateInputFile,
  type CompressRequest,
  type CompressResult,
  type OutputFormat,
} from '@/lib/imageCompress'
import { createWorkerClient, isAbortError } from '@/lib/workerClient'
import meta from './meta'

type PreviewMode = 'compare' | 'side-by-side' | 'output'

interface CompressItem {
  id: string
  file: File
  originalUrl: string | null
  output: CompressResult | null
  requestedFormat: OutputFormat
  url: string | null
  error: string
}

const MAX_DIMENSION = 16384
const PROCESS_DELAY_MS = 250
const PREVIEW_MODES: readonly { value: PreviewMode; label: string }[] = [
  { value: 'compare', label: 'Compare' },
  { value: 'side-by-side', label: 'Side by side' },
  { value: 'output', label: 'Output only' },
]

const qualityId = useId()
const widthId = useId()
const heightId = useId()
const dimensionErrorId = useId()

const files = ref<File[]>([])
const format = ref<OutputFormat>('image/jpeg')
const quality = ref(80)
const maxWidth = ref<number | string>('')
const maxHeight = ref<number | string>('')
const previewMode = ref<PreviewMode>('compare')
const splitPercent = ref(50)
const items = ref<CompressItem[]>([])
const loading = ref(false)
const progressText = ref('')
const error = ref('')

const imageWorker = canEncodeOffscreen()
  ? createWorkerClient<CompressRequest, CompressResult>(
      () => new Worker(new URL('./image.worker.ts', import.meta.url), { type: 'module' }),
    )
  : null

let requestCounter = 0

function parseDimension(raw: number | string): { value: number | null; valid: boolean } {
  if (raw === '') return { value: null, valid: true }
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 1 || value > MAX_DIMENSION) {
    return { value: null, valid: false }
  }
  return { value, valid: true }
}

const widthLimit = computed(() => parseDimension(maxWidth.value))
const heightLimit = computed(() => parseDimension(maxHeight.value))
const dimensionError = computed(() =>
  widthLimit.value.valid && heightLimit.value.valid
    ? ''
    : `Max width and height must be whole numbers from 1 to ${MAX_DIMENSION.toLocaleString('en-US')}.`,
)
const isLossy = computed(() => OUTPUT_FORMATS.find((item) => item.value === format.value)?.lossy ?? false)
const isBatch = computed(() => files.value.length > 1)

function revokeItems(list: CompressItem[]): void {
  for (const item of list) {
    if (item.url) URL.revokeObjectURL(item.url)
    if (item.originalUrl) URL.revokeObjectURL(item.originalUrl)
  }
}

function replaceItems(next: CompressItem[]): void {
  revokeItems(items.value)
  items.value = next
}

async function runCompression(): Promise<void> {
  const currentFiles = files.value
  if (currentFiles.length === 0 || dimensionError.value) return

  imageWorker?.cancel()
  const token = ++requestCounter
  const requestedFormat = format.value
  const currentOptions = {
    format: requestedFormat,
    quality: quality.value / 100,
    maxWidth: widthLimit.value.value,
    maxHeight: heightLimit.value.value,
  }

  loading.value = true
  error.value = ''
  progressText.value =
    currentFiles.length > 1 ? `Processing image 1 of ${currentFiles.length}...` : 'Processing image...'

  const nextItems: CompressItem[] = []

  try {
    for (let index = 0; index < currentFiles.length; index++) {
      const current = currentFiles[index]
      if (!current) continue
      if (token !== requestCounter) {
        revokeItems(nextItems)
        return
      }

      if (currentFiles.length > 1) {
        progressText.value = `Processing image ${index + 1} of ${currentFiles.length}...`
      }

      const validationError = validateInputFile(current)
      if (validationError) {
        nextItems.push({
          id: `${current.name}-${current.size}-${index}`,
          file: current,
          originalUrl: null,
          output: null,
          requestedFormat,
          url: null,
          error: validationError,
        })
        continue
      }

      const request: CompressRequest = {
        file: current,
        options: currentOptions,
      }

      try {
        const output = imageWorker ? await imageWorker.run(request) : await compressImage(request)
        if (token !== requestCounter) {
          revokeItems(nextItems)
          return
        }
        nextItems.push({
          id: `${current.name}-${current.size}-${index}`,
          file: current,
          originalUrl: currentFiles.length === 1 ? URL.createObjectURL(current) : null,
          output,
          requestedFormat,
          url: URL.createObjectURL(output.blob),
          error: '',
        })
      } catch (err: unknown) {
        if (isAbortError(err) || token !== requestCounter) {
          revokeItems(nextItems)
          return
        }
        nextItems.push({
          id: `${current.name}-${current.size}-${index}`,
          file: current,
          originalUrl: null,
          output: null,
          requestedFormat,
          url: null,
          error: err instanceof Error ? err.message : 'Failed to process the image.',
        })
      }
    }

    if (token === requestCounter) {
      replaceItems(nextItems)
      if (currentFiles.length === 1 && nextItems[0]?.error) {
        error.value = nextItems[0].error
      }
    } else {
      revokeItems(nextItems)
    }
  } finally {
    if (token === requestCounter) {
      loading.value = false
      progressText.value = ''
    }
  }
}

const scheduleCompression = debounce(() => void runCompression(), PROCESS_DELAY_MS)

function reset(): void {
  requestCounter += 1
  scheduleCompression.cancel()
  imageWorker?.cancel()
  files.value = []
  loading.value = false
  progressText.value = ''
  error.value = ''
  replaceItems([])
}

function handleFilesSelect(selected: File[]): void {
  reset()
  if (selected.length === 0) return

  if (selected.length === 1 && selected[0]) {
    const validationError = validateInputFile(selected[0])
    if (validationError) {
      error.value = validationError
      return
    }
  }

  splitPercent.value = 50
  files.value = selected
  void runCompression()
}

function triggerDownload(url: string, filename: string): void {
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
}

function downloadAll(): void {
  const downloadable = batchRows.value.filter((row) => row.url && row.downloadName)
  downloadable.forEach((row, index) => {
    setTimeout(() => {
      if (row.url && row.downloadName) {
        triggerDownload(row.url, row.downloadName)
      }
    }, index * 150)
  })
}

watch([format, quality, maxWidth, maxHeight], () => {
  if (files.value.length > 0) scheduleCompression()
})

onBeforeUnmount(() => {
  scheduleCompression.cancel()
  imageWorker?.dispose()
  replaceItems([])
})

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString('en-US', { maximumFractionDigits: 1 })} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString('en-US', { maximumFractionDigits: 2 })} MB`
}

function formatDimensions(width: number, height: number): string {
  return `${width.toLocaleString('en-US')} × ${height.toLocaleString('en-US')} px`
}

function formatChange(originalBytes: number, outputBytes: number): { text: string; grew: boolean } {
  if (originalBytes === 0) return { text: '0%', grew: false }
  const change = ((outputBytes - originalBytes) / originalBytes) * 100
  return {
    text: `${change > 0 ? '+' : ''}${change.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`,
    grew: change > 0,
  }
}

const singleSummary = computed(() => {
  if (isBatch.value) return null
  const entry = items.value[0]
  if (!entry?.output || !entry.url) return null

  const { file, output, requestedFormat, url, originalUrl } = entry
  const outputFormat = OUTPUT_FORMATS.find((item) => item.value === output.blob.type)
  const requestedLabel = OUTPUT_FORMATS.find((item) => item.value === requestedFormat)?.label ?? ''
  const change = formatChange(file.size, output.blob.size)

  return {
    items: [
      { label: 'Original', size: formatBytes(file.size), dimensions: formatDimensions(output.sourceWidth, output.sourceHeight) },
      { label: 'Output', size: formatBytes(output.blob.size), dimensions: formatDimensions(output.width, output.height) },
    ],
    changeText: change.text,
    grew: change.grew,
    formatWarning:
      output.blob.type !== requestedFormat
        ? `This browser can't export to ${requestedLabel} yet, so the output was saved as ${outputFormat?.label ?? output.blob.type}.`
        : '',
    downloadName: buildOutputName(file.name, output.blob.type),
    url,
    originalUrl,
  }
})

const batchRows = computed(() => {
  if (!isBatch.value) return []
  return items.value.map((entry) => {
    if (!entry.output || !entry.url) {
      return {
        id: entry.id,
        name: entry.file.name,
        originalSize: formatBytes(entry.file.size),
        outputSize: '',
        dimensions: '',
        changeText: '',
        grew: false,
        downloadName: '',
        url: null,
        error: entry.error,
      }
    }
    const change = formatChange(entry.file.size, entry.output.blob.size)
    return {
      id: entry.id,
      name: entry.file.name,
      originalSize: formatBytes(entry.file.size),
      outputSize: formatBytes(entry.output.blob.size),
      dimensions: formatDimensions(entry.output.width, entry.output.height),
      changeText: change.text,
      grew: change.grew,
      downloadName: buildOutputName(entry.file.name, entry.output.blob.type),
      url: entry.url,
      error: '',
    }
  })
})

const batchSummary = computed(() => {
  if (!isBatch.value || items.value.length === 0) return null
  const succeeded = items.value.filter((entry) => entry.output !== null)
  if (succeeded.length === 0) {
    return {
      totalCount: items.value.length,
      successCount: 0,
      originalText: '—',
      outputText: '—',
      changeText: '—',
      grew: false,
    }
  }
  const totalOriginal = succeeded.reduce((sum, entry) => sum + entry.file.size, 0)
  const totalOutput = succeeded.reduce((sum, entry) => sum + (entry.output?.blob.size ?? 0), 0)
  const change = formatChange(totalOriginal, totalOutput)

  return {
    totalCount: items.value.length,
    successCount: succeeded.length,
    originalText: formatBytes(totalOriginal),
    outputText: formatBytes(totalOutput),
    changeText: change.text,
    grew: change.grew,
  }
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <FileDrop
        :accept="ACCEPTED_INPUT_TYPES.join(',')"
        multiple
        label="Drag and drop one or more images here, or click to browse"
        hint="JPEG, PNG, WebP, GIF, BMP, or AVIF up to 50 MB each. Images are processed locally in your browser."
        @select-multiple="handleFilesSelect"
        @clear="reset"
      />

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <fieldset class="flex flex-col gap-2">
          <legend class="mb-2 font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Output format
          </legend>
          <div class="inline-flex w-fit rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800">
            <button
              v-for="option in OUTPUT_FORMATS"
              :key="option.value"
              type="button"
              :aria-pressed="format === option.value"
              :class="[
                'rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
                format === option.value
                  ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
              ]"
              @click="format = option.value"
            >
              {{ option.label }}
            </button>
          </div>
        </fieldset>

        <div class="flex flex-col gap-2">
          <div class="flex items-baseline justify-between gap-3">
            <label
              :for="qualityId"
              class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400"
            >
              Quality
            </label>
            <span class="font-mono text-sm tabular-nums text-stone-900 dark:text-stone-100">
              {{ isLossy ? `${quality}%` : '—' }}
            </span>
          </div>
          <input
            :id="qualityId"
            v-model.number="quality"
            type="range"
            min="10"
            max="100"
            step="1"
            :disabled="!isLossy"
            class="w-full cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50"
          />
          <p v-if="!isLossy" class="text-xs text-stone-500 dark:text-stone-400">
            PNG is lossless, so the quality setting is not used.
          </p>
        </div>

        <div class="flex flex-col gap-2 sm:col-span-2">
          <span class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Max size
          </span>
          <div class="flex flex-wrap items-end gap-4">
            <div class="flex flex-col gap-1.5">
              <label :for="widthId" class="text-sm font-medium text-stone-700 dark:text-stone-200">Width (px)</label>
              <input
                :id="widthId"
                v-model.number="maxWidth"
                type="number"
                min="1"
                :max="MAX_DIMENSION"
                step="1"
                inputmode="numeric"
                placeholder="Original"
                :aria-invalid="!widthLimit.valid"
                :aria-describedby="dimensionError ? dimensionErrorId : undefined"
                :class="[
                  'w-32 rounded-md border bg-white px-3 py-2 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
                  widthLimit.valid
                    ? 'border-stone-200 focus:border-accent-500 focus:ring-accent-500/20 dark:border-stone-700'
                    : 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20',
                ]"
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label :for="heightId" class="text-sm font-medium text-stone-700 dark:text-stone-200">Height (px)</label>
              <input
                :id="heightId"
                v-model.number="maxHeight"
                type="number"
                min="1"
                :max="MAX_DIMENSION"
                step="1"
                inputmode="numeric"
                placeholder="Original"
                :aria-invalid="!heightLimit.valid"
                :aria-describedby="dimensionError ? dimensionErrorId : undefined"
                :class="[
                  'w-32 rounded-md border bg-white px-3 py-2 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
                  heightLimit.valid
                    ? 'border-stone-200 focus:border-accent-500 focus:ring-accent-500/20 dark:border-stone-700'
                    : 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20',
                ]"
              />
            </div>
          </div>
          <p v-if="dimensionError" :id="dimensionErrorId" class="text-xs text-rose-700 dark:text-rose-400">
            {{ dimensionError }}
          </p>
          <p v-else class="text-xs text-stone-500 dark:text-stone-400">
            The aspect ratio is preserved. Leave empty to keep the original size; images are never upscaled.
          </p>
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
        {{ progressText || 'Processing image...' }}
      </p>

      <section v-if="singleSummary" class="flex flex-col gap-4 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Result
          </h2>
          <div
            v-if="singleSummary.originalUrl"
            role="group"
            aria-label="Preview mode"
            class="inline-flex rounded-md border border-stone-200 bg-stone-100 p-0.5 dark:border-stone-700 dark:bg-stone-800"
          >
            <button
              v-for="option in PREVIEW_MODES"
              :key="option.value"
              type="button"
              :aria-pressed="previewMode === option.value"
              :class="[
                'rounded-md px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
                previewMode === option.value
                  ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
              ]"
              @click="previewMode = option.value"
            >
              {{ option.label }}
            </button>
          </div>
        </div>

        <div
          v-if="previewMode === 'compare' && singleSummary.originalUrl"
          class="flex flex-col items-center gap-2 rounded-md border border-stone-200 bg-stone-100 p-3 dark:border-stone-800 dark:bg-stone-950"
        >
          <div
            class="relative inline-block max-w-full overflow-hidden rounded-sm select-none focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-500"
          >
            <img
              :src="singleSummary.url"
              alt="Compressed image preview"
              class="block max-h-96 w-auto max-w-full"
            />
            <img
              :src="singleSummary.originalUrl"
              alt="Original image preview"
              class="pointer-events-none absolute inset-0 size-full object-fill"
              :style="{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }"
            />
            <span
              class="pointer-events-none absolute top-2 left-2 rounded bg-stone-950/75 px-2 py-0.5 font-mono text-[11px] text-white"
            >
              Original
            </span>
            <span
              class="pointer-events-none absolute top-2 right-2 rounded bg-stone-950/75 px-2 py-0.5 font-mono text-[11px] text-white"
            >
              Compressed
            </span>
            <div
              class="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white/90"
              :style="{ left: `${splitPercent}%` }"
              aria-hidden="true"
            >
              <span
                class="absolute top-1/2 left-1/2 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-stone-950/90 text-xs text-white"
              >
                <i class="bi bi-arrow-left-right leading-none" />
              </span>
            </div>
            <input
              v-model.number="splitPercent"
              type="range"
              min="0"
              max="100"
              step="1"
              aria-label="Drag to compare original and compressed image"
              class="absolute inset-0 z-10 size-full cursor-ew-resize opacity-0"
            />
          </div>
          <p class="font-mono text-[11px] text-stone-500 dark:text-stone-400">
            Drag slider or use arrow keys to compare Original vs Compressed
          </p>
        </div>

        <div
          v-else-if="previewMode === 'side-by-side' && singleSummary.originalUrl"
          class="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <div class="flex flex-col gap-2 rounded-md border border-stone-200 bg-stone-100 p-3 dark:border-stone-800 dark:bg-stone-950">
            <span class="font-mono text-[11px] tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Original
            </span>
            <div class="flex flex-1 items-center justify-center">
              <img
                :src="singleSummary.originalUrl"
                alt="Original image preview"
                class="max-h-80 w-auto max-w-full object-contain"
              />
            </div>
          </div>
          <div class="flex flex-col gap-2 rounded-md border border-stone-200 bg-stone-100 p-3 dark:border-stone-800 dark:bg-stone-950">
            <span class="font-mono text-[11px] tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Compressed
            </span>
            <div class="flex flex-1 items-center justify-center">
              <img
                :src="singleSummary.url"
                alt="Compressed image preview"
                class="max-h-80 w-auto max-w-full object-contain"
              />
            </div>
          </div>
        </div>

        <div
          v-else
          class="flex justify-center rounded-md border border-stone-200 bg-stone-100 p-3 dark:border-stone-800 dark:bg-stone-950"
        >
          <img
            :src="singleSummary.url"
            alt="Preview of the compressed image"
            class="max-h-96 w-auto max-w-full object-contain"
          />
        </div>

        <dl class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div
            v-for="item in singleSummary.items"
            :key="item.label"
            class="rounded-md border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60"
          >
            <dt class="text-xs font-semibold text-stone-600 dark:text-stone-300">{{ item.label }}</dt>
            <dd class="mt-1 font-mono text-lg font-medium tabular-nums text-stone-900 dark:text-stone-100">
              {{ item.size }}
            </dd>
            <dd class="font-mono text-xs text-stone-500 dark:text-stone-400">{{ item.dimensions }}</dd>
          </div>
          <div class="rounded-md border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60">
            <dt class="text-xs font-semibold text-stone-600 dark:text-stone-300">Size change</dt>
            <dd
              :class="[
                'mt-1 font-mono text-lg font-medium tabular-nums',
                singleSummary.grew ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400',
              ]"
            >
              {{ singleSummary.changeText }}
            </dd>
          </div>
        </dl>

        <div
          v-if="singleSummary.grew || singleSummary.formatWarning"
          class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
        >
          <p v-if="singleSummary.formatWarning">{{ singleSummary.formatWarning }}</p>
          <p v-if="singleSummary.grew">
            The output is larger than the original file. Try lowering the quality, choosing another format, or reducing the size.
          </p>
        </div>

        <a
          :href="singleSummary.url"
          :download="singleSummary.downloadName"
          class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 sm:w-fit"
        >
          <i class="bi bi-download leading-none" aria-hidden="true" />
          <span>Download {{ singleSummary.downloadName }}</span>
        </a>
      </section>

      <section v-else-if="batchSummary" class="flex flex-col gap-4 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Batch results ({{ batchSummary.successCount }} / {{ batchSummary.totalCount }})
          </h2>
          <button
            v-if="batchSummary.successCount > 0"
            type="button"
            class="inline-flex items-center gap-2 rounded-md bg-accent-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            @click="downloadAll"
          >
            <i class="bi bi-download leading-none" aria-hidden="true" />
            <span>Download all ({{ batchSummary.successCount }})</span>
          </button>
        </div>

        <dl class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="rounded-md border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60">
            <dt class="text-xs font-semibold text-stone-600 dark:text-stone-300">Total original</dt>
            <dd class="mt-1 font-mono text-lg font-medium tabular-nums text-stone-900 dark:text-stone-100">
              {{ batchSummary.originalText }}
            </dd>
          </div>
          <div class="rounded-md border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60">
            <dt class="text-xs font-semibold text-stone-600 dark:text-stone-300">Total output</dt>
            <dd class="mt-1 font-mono text-lg font-medium tabular-nums text-stone-900 dark:text-stone-100">
              {{ batchSummary.outputText }}
            </dd>
          </div>
          <div class="rounded-md border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60">
            <dt class="text-xs font-semibold text-stone-600 dark:text-stone-300">Total change</dt>
            <dd
              :class="[
                'mt-1 font-mono text-lg font-medium tabular-nums',
                batchSummary.grew ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400',
              ]"
            >
              {{ batchSummary.changeText }}
            </dd>
          </div>
        </dl>

        <ul class="divide-y divide-stone-200 rounded-md border border-stone-200 dark:divide-stone-800 dark:border-stone-800">
          <li
            v-for="row in batchRows"
            :key="row.id"
            class="flex flex-wrap items-center justify-between gap-3 p-3"
          >
            <div class="flex min-w-0 flex-1 items-center gap-3">
              <div
                class="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-stone-200 bg-stone-100 dark:border-stone-800 dark:bg-stone-950"
              >
                <img
                  v-if="row.url"
                  :src="row.url"
                  :alt="`Preview of ${row.name}`"
                  class="size-full object-cover"
                />
                <i v-else class="bi bi-exclamation-triangle text-rose-500" aria-hidden="true" />
              </div>
              <div class="min-w-0">
                <p class="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                  {{ row.name }}
                </p>
                <p v-if="row.error" class="text-xs text-rose-700 dark:text-rose-400">
                  {{ row.error }}
                </p>
                <p v-else class="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
                  {{ row.originalSize }} &rarr; {{ row.outputSize }}
                  <span
                    :class="[
                      'ml-1 font-medium',
                      row.grew ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400',
                    ]"
                  >
                    ({{ row.changeText }})
                  </span>
                  &middot; {{ row.dimensions }}
                </p>
              </div>
            </div>

            <a
              v-if="row.url"
              :href="row.url"
              :download="row.downloadName"
              class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 text-xs font-medium text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400"
            >
              <i class="bi bi-download leading-none" aria-hidden="true" />
              <span>Download</span>
            </a>
          </li>
        </ul>
      </section>
    </div>
  </ToolLayout>
</template>
