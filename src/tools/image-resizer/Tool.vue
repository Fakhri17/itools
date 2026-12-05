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
  validateInputFile,
  type CompressResult,
  type OutputFormat,
  type Size,
} from '@/lib/imageCompress'
import {
  MAX_RESIZE_DIMENSION,
  MAX_RESIZE_PERCENT,
  MIN_RESIZE_PERCENT,
  resizeImage,
  resolveResizeTarget,
  validateResizeTarget,
  type ResizeMode,
  type ResizeOptions,
  type ResizeRequest,
} from '@/lib/imageResize'
import { createWorkerClient, isAbortError } from '@/lib/workerClient'
import meta from './meta'

interface ResizeItem {
  id: string
  file: File
  output: CompressResult | null
  url: string | null
  error: string
}

const LOSSY_QUALITY = 0.92
const PROCESS_DELAY_MS = 300
const PERCENT_PRESETS = [25, 50, 75, 150, 200] as const
const MODES: readonly { value: ResizeMode; label: string }[] = [
  { value: 'pixels', label: 'Pixels' },
  { value: 'percent', label: 'Percent' },
]

const widthId = useId()
const heightId = useId()
const percentId = useId()
const keepAspectId = useId()
const inputErrorId = useId()

const files = ref<File[]>([])
const sourceSize = ref<Size | null>(null)
const mode = ref<ResizeMode>('pixels')
const width = ref<number | string>('')
const height = ref<number | string>('')
const percent = ref<number | string>(50)
const keepAspect = ref(true)
const format = ref<OutputFormat>('image/png')
const items = ref<ResizeItem[]>([])
const loading = ref(false)
const progressText = ref('')
const error = ref('')

const resizeWorker = canEncodeOffscreen()
  ? createWorkerClient<ResizeRequest, CompressResult>(
      () => new Worker(new URL('./resize.worker.ts', import.meta.url), { type: 'module' }),
    )
  : null

let requestCounter = 0

function parseInteger(raw: number | string, min: number, max: number): number | null {
  if (raw === '') return null
  const value = Number(raw)
  return Number.isInteger(value) && value >= min && value <= max ? value : null
}

const isBatch = computed(() => files.value.length > 1)
const hasFiles = computed(() => files.value.length > 0)

const widthValue = computed(() => parseInteger(width.value, 1, MAX_RESIZE_DIMENSION))
const heightValue = computed(() => parseInteger(height.value, 1, MAX_RESIZE_DIMENSION))
const percentValue = computed(() => parseInteger(percent.value, MIN_RESIZE_PERCENT, MAX_RESIZE_PERCENT))

const widthInvalid = computed(() => width.value !== '' && widthValue.value === null)
const heightInvalid = computed(() => height.value !== '' && heightValue.value === null)
const percentInvalid = computed(() => percentValue.value === null)

const inputError = computed(() => {
  if (mode.value === 'percent') {
    return percentInvalid.value
      ? `Percentage must be a whole number from ${MIN_RESIZE_PERCENT} to ${MAX_RESIZE_PERCENT}.`
      : ''
  }
  if (widthInvalid.value || heightInvalid.value) {
    return `Width and height must be whole numbers from 1 to ${MAX_RESIZE_DIMENSION.toLocaleString('en-US')}.`
  }
  return ''
})

const options = computed<ResizeOptions | null>(() => {
  if (inputError.value) return null
  return {
    mode: mode.value,
    width: widthValue.value,
    height: heightValue.value,
    percent: percentValue.value ?? 100,
    keepAspect: keepAspect.value,
    format: format.value,
    quality: LOSSY_QUALITY,
  }
})

const target = computed(() =>
  sourceSize.value && options.value ? resolveResizeTarget(sourceSize.value, options.value) : null,
)
const targetError = computed(() => (target.value ? validateResizeTarget(target.value) : null))

function revokeItems(list: ResizeItem[]): void {
  for (const item of list) {
    if (item.url) URL.revokeObjectURL(item.url)
  }
}

function replaceItems(next: ResizeItem[]): void {
  revokeItems(items.value)
  items.value = next
}

async function runResize(): Promise<void> {
  const currentFiles = files.value
  const currentOptions = options.value
  if (currentFiles.length === 0 || !currentOptions) return
  if (!isBatch.value && targetError.value) return

  resizeWorker?.cancel()
  const token = ++requestCounter

  loading.value = true
  error.value = ''
  progressText.value =
    currentFiles.length > 1 ? `Resizing image 1 of ${currentFiles.length}...` : 'Resizing image...'

  const nextItems: ResizeItem[] = []

  try {
    for (let index = 0; index < currentFiles.length; index++) {
      const current = currentFiles[index]
      if (!current) continue
      if (token !== requestCounter) {
        revokeItems(nextItems)
        return
      }

      if (currentFiles.length > 1) {
        progressText.value = `Resizing image ${index + 1} of ${currentFiles.length}...`
      }

      const validationError = validateInputFile(current)
      if (validationError) {
        nextItems.push({
          id: `${current.name}-${current.size}-${index}`,
          file: current,
          output: null,
          url: null,
          error: validationError,
        })
        continue
      }

      const request: ResizeRequest = { file: current, options: currentOptions }

      try {
        const output = resizeWorker ? await resizeWorker.run(request) : await resizeImage(request)
        if (token !== requestCounter) {
          revokeItems(nextItems)
          return
        }
        nextItems.push({
          id: `${current.name}-${current.size}-${index}`,
          file: current,
          output,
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
          output: null,
          url: null,
          error: err instanceof Error ? err.message : 'Failed to resize the image.',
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

const scheduleResize = debounce(() => void runResize(), PROCESS_DELAY_MS)

function readImageSize(selected: File): Promise<Size> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(selected)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('The image could not be read. The file may be corrupt or its format unsupported by this browser.'))
    }
    image.src = url
  })
}

function reset(): void {
  requestCounter += 1
  scheduleResize.cancel()
  resizeWorker?.cancel()
  files.value = []
  sourceSize.value = null
  loading.value = false
  progressText.value = ''
  error.value = ''
  replaceItems([])
}

async function handleFilesSelect(selected: File[]): Promise<void> {
  reset()
  if (selected.length === 0) return

  if (selected.length === 1 && selected[0]) {
    const single = selected[0]
    const validationError = validateInputFile(single)
    if (validationError) {
      error.value = validationError
      return
    }

    const token = requestCounter
    try {
      const size = await readImageSize(single)
      if (token !== requestCounter) return
      sourceSize.value = size
      width.value = size.width
      height.value = size.height
      format.value = OUTPUT_FORMATS.some((item) => item.value === single.type)
        ? (single.type as OutputFormat)
        : 'image/png'
      files.value = [single]
      void runResize()
    } catch (err: unknown) {
      if (token === requestCounter) {
        error.value = err instanceof Error ? err.message : 'The image could not be read.'
      }
    }
    return
  }

  sourceSize.value = null
  width.value = ''
  height.value = ''
  mode.value = 'percent'
  files.value = selected
  void runResize()
}

function syncHeightFromWidth(): void {
  const source = sourceSize.value
  if (!keepAspect.value || !source || widthValue.value === null) return
  height.value = Math.max(1, Math.round((widthValue.value * source.height) / source.width))
}

function syncWidthFromHeight(): void {
  const source = sourceSize.value
  if (!keepAspect.value || !source || heightValue.value === null) return
  width.value = Math.max(1, Math.round((heightValue.value * source.width) / source.height))
}

function resetToOriginal(): void {
  const source = sourceSize.value
  if (!source) return
  width.value = source.width
  height.value = source.height
  percent.value = 100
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

watch(keepAspect, (enabled) => {
  if (enabled) syncHeightFromWidth()
})

watch([mode, width, height, percent, keepAspect, format], () => {
  if (files.value.length > 0) scheduleResize()
})

onBeforeUnmount(() => {
  scheduleResize.cancel()
  resizeWorker?.dispose()
  replaceItems([])
})

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString('en-US', { maximumFractionDigits: 1 })} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString('en-US', { maximumFractionDigits: 2 })} MB`
}

function formatDimensions(size: Size): string {
  return `${size.width.toLocaleString('en-US')} × ${size.height.toLocaleString('en-US')} px`
}

const singleSummary = computed(() => {
  if (isBatch.value) return null
  const entry = items.value[0]
  if (!entry?.output || !entry.url) return null

  const { file, output, url } = entry
  const outputLabel = OUTPUT_FORMATS.find((item) => item.value === output.blob.type)?.label ?? output.blob.type
  const requestedLabel = OUTPUT_FORMATS.find((item) => item.value === format.value)?.label ?? ''

  return {
    items: [
      { label: 'Original', size: formatBytes(file.size), dimensions: formatDimensions({ width: output.sourceWidth, height: output.sourceHeight }) },
      { label: 'Output', size: formatBytes(output.blob.size), dimensions: formatDimensions(output) },
    ],
    formatWarning:
      output.blob.type !== format.value
        ? `This browser can't export to ${requestedLabel} yet, so the output was saved as ${outputLabel}.`
        : '',
    downloadName: buildOutputName(file.name, output.blob.type, `${output.width}x${output.height}`),
    url,
  }
})

const batchRows = computed(() => {
  if (!isBatch.value) return []
  return items.value.map((entry) => {
    if (!entry.output || !entry.url) {
      return {
        id: entry.id,
        name: entry.file.name,
        sourceDimensions: '',
        outputDimensions: '',
        outputSize: '',
        downloadName: '',
        url: null,
        error: entry.error,
      }
    }
    return {
      id: entry.id,
      name: entry.file.name,
      sourceDimensions: formatDimensions({ width: entry.output.sourceWidth, height: entry.output.sourceHeight }),
      outputDimensions: formatDimensions(entry.output),
      outputSize: formatBytes(entry.output.blob.size),
      downloadName: buildOutputName(entry.file.name, entry.output.blob.type, `${entry.output.width}x${entry.output.height}`),
      url: entry.url,
      error: '',
    }
  })
})

const batchSuccessCount = computed(() => items.value.filter((entry) => entry.output !== null).length)

const inputClass = (invalid: boolean): string[] => [
  'w-32 rounded-md border bg-white px-3 py-2 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:bg-stone-950 dark:text-stone-100',
  invalid
    ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20'
    : 'border-stone-200 focus:border-accent-500 focus:ring-accent-500/20 dark:border-stone-700',
]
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
            Resize by
          </legend>
          <div class="inline-flex w-fit rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800">
            <button
              v-for="option in MODES"
              :key="option.value"
              type="button"
              :aria-pressed="mode === option.value"
              :class="[
                'rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
                mode === option.value
                  ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
              ]"
              @click="mode = option.value"
            >
              {{ option.label }}
            </button>
          </div>
        </fieldset>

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
      </div>

      <div class="flex flex-col gap-3">
        <template v-if="mode === 'pixels'">
          <div class="flex flex-wrap items-end gap-4">
            <div class="flex flex-col gap-1.5">
              <label :for="widthId" class="text-sm font-medium text-stone-700 dark:text-stone-200">Width (px)</label>
              <input
                :id="widthId"
                v-model.number="width"
                type="number"
                min="1"
                :max="MAX_RESIZE_DIMENSION"
                step="1"
                inputmode="numeric"
                placeholder="Auto"
                :disabled="!hasFiles"
                :aria-invalid="widthInvalid"
                :aria-describedby="inputError ? inputErrorId : undefined"
                :class="inputClass(widthInvalid)"
                @input="syncHeightFromWidth"
              />
            </div>

            <div class="flex flex-col gap-1.5">
              <label :for="heightId" class="text-sm font-medium text-stone-700 dark:text-stone-200">Height (px)</label>
              <input
                :id="heightId"
                v-model.number="height"
                type="number"
                min="1"
                :max="MAX_RESIZE_DIMENSION"
                step="1"
                inputmode="numeric"
                placeholder="Auto"
                :disabled="!hasFiles"
                :aria-invalid="heightInvalid"
                :aria-describedby="inputError ? inputErrorId : undefined"
                :class="inputClass(heightInvalid)"
                @input="syncWidthFromHeight"
              />
            </div>

            <div class="flex items-center gap-2 pb-2.5">
              <input
                :id="keepAspectId"
                v-model="keepAspect"
                type="checkbox"
                class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              />
              <label :for="keepAspectId" class="text-sm text-stone-700 dark:text-stone-200">Lock aspect ratio</label>
            </div>
          </div>
        </template>

        <template v-else>
          <div class="flex flex-wrap items-end gap-4">
            <div class="flex flex-col gap-1.5">
              <label :for="percentId" class="text-sm font-medium text-stone-700 dark:text-stone-200">Scale (%)</label>
              <input
                :id="percentId"
                v-model.number="percent"
                type="number"
                :min="MIN_RESIZE_PERCENT"
                :max="MAX_RESIZE_PERCENT"
                step="1"
                inputmode="numeric"
                :disabled="!hasFiles"
                :aria-invalid="percentInvalid"
                :aria-describedby="inputError ? inputErrorId : undefined"
                :class="inputClass(percentInvalid)"
              />
            </div>

            <div class="flex flex-wrap gap-1.5 pb-1">
              <button
                v-for="preset in PERCENT_PRESETS"
                :key="preset"
                type="button"
                :disabled="!hasFiles"
                :aria-pressed="percent === preset"
                :class="[
                  'rounded-md border px-2.5 py-1.5 font-mono text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50',
                  percent === preset
                    ? 'border-accent-600 bg-accent-50 text-accent-800 dark:border-accent-400 dark:bg-accent-950/50 dark:text-accent-200'
                    : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-500',
                ]"
                @click="percent = preset"
              >
                {{ preset }}%
              </button>
            </div>
          </div>
        </template>

        <p v-if="inputError || targetError" :id="inputErrorId" class="text-xs text-rose-700 dark:text-rose-400">
          {{ inputError || targetError }}
        </p>
        <div v-else-if="sourceSize && target" class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
          <span class="font-mono tabular-nums">
            {{ formatDimensions(sourceSize) }} &rarr; {{ formatDimensions(target) }}
          </span>
          <button
            type="button"
            class="rounded-sm font-medium text-accent-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400"
            @click="resetToOriginal"
          >
            Reset to original size
          </button>
        </div>
        <p v-else-if="isBatch" class="text-xs text-stone-500 dark:text-stone-400">
          <template v-if="mode === 'pixels' && keepAspect">
            With aspect ratio locked, enter either width or height to scale all {{ files.length }} images proportionally.
          </template>
          <template v-else>
            Settings apply to all {{ files.length }} selected images.
          </template>
        </p>
        <p v-else class="text-xs text-stone-500 dark:text-stone-400">
          Choose one or more images first. Images can be scaled down or up.
        </p>
      </div>

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <p v-if="loading" class="text-sm text-stone-500 dark:text-stone-400" aria-live="polite">
        {{ progressText || 'Resizing image...' }}
      </p>

      <section v-if="singleSummary" class="flex flex-col gap-4 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Result
        </h2>

        <div class="flex justify-center rounded-md border border-stone-200 bg-stone-100 p-3 dark:border-stone-800 dark:bg-stone-950">
          <img
            :src="singleSummary.url"
            alt="Preview of the resized image"
            class="max-h-96 w-auto max-w-full object-contain"
          />
        </div>

        <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            v-for="item in singleSummary.items"
            :key="item.label"
            class="rounded-md border border-stone-200 bg-stone-50 p-3.5 dark:border-stone-800 dark:bg-stone-950/60"
          >
            <dt class="text-xs font-semibold text-stone-600 dark:text-stone-300">{{ item.label }}</dt>
            <dd class="mt-1 font-mono text-lg font-medium tabular-nums text-stone-900 dark:text-stone-100">
              {{ item.dimensions }}
            </dd>
            <dd class="font-mono text-xs text-stone-500 dark:text-stone-400">{{ item.size }}</dd>
          </div>
        </dl>

        <div
          v-if="singleSummary.formatWarning"
          class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
        >
          {{ singleSummary.formatWarning }}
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

      <section v-else-if="isBatch && items.length > 0" class="flex flex-col gap-4 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Batch results ({{ batchSuccessCount }} / {{ items.length }})
          </h2>
          <button
            v-if="batchSuccessCount > 0"
            type="button"
            class="inline-flex items-center gap-2 rounded-md bg-accent-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            @click="downloadAll"
          >
            <i class="bi bi-download leading-none" aria-hidden="true" />
            <span>Download all ({{ batchSuccessCount }})</span>
          </button>
        </div>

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
                  {{ row.sourceDimensions }} &rarr; {{ row.outputDimensions }} &middot; {{ row.outputSize }}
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
