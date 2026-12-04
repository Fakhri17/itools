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

interface ProcessedImage {
  output: CompressResult
  url: string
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

const file = ref<File | null>(null)
const sourceSize = ref<Size | null>(null)
const mode = ref<ResizeMode>('pixels')
const width = ref<number | string>('')
const height = ref<number | string>('')
const percent = ref<number | string>(50)
const keepAspect = ref(true)
const format = ref<OutputFormat>('image/png')
const processed = ref<ProcessedImage | null>(null)
const loading = ref(false)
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

function setProcessed(next: ProcessedImage | null): void {
  if (processed.value) URL.revokeObjectURL(processed.value.url)
  processed.value = next
}

async function runResize(): Promise<void> {
  const current = file.value
  const currentOptions = options.value
  if (!current || !currentOptions || targetError.value) return

  resizeWorker?.cancel()
  const token = ++requestCounter
  const request: ResizeRequest = { file: current, options: currentOptions }

  loading.value = true
  error.value = ''

  try {
    const output = resizeWorker ? await resizeWorker.run(request) : await resizeImage(request)
    if (token === requestCounter) {
      setProcessed({ output, url: URL.createObjectURL(output.blob) })
    }
  } catch (err: unknown) {
    if (isAbortError(err)) return
    if (token === requestCounter) {
      setProcessed(null)
      error.value = err instanceof Error ? err.message : 'Failed to resize the image.'
    }
  } finally {
    if (token === requestCounter) loading.value = false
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
  file.value = null
  sourceSize.value = null
  loading.value = false
  error.value = ''
  setProcessed(null)
}

async function handleFileSelect(selected: File): Promise<void> {
  reset()
  const validationError = validateInputFile(selected)
  if (validationError) {
    error.value = validationError
    return
  }

  const token = requestCounter
  try {
    const size = await readImageSize(selected)
    if (token !== requestCounter) return
    sourceSize.value = size
    width.value = size.width
    height.value = size.height
    format.value = OUTPUT_FORMATS.some((item) => item.value === selected.type)
      ? (selected.type as OutputFormat)
      : 'image/png'
    file.value = selected
    void runResize()
  } catch (err: unknown) {
    if (token === requestCounter) {
      error.value = err instanceof Error ? err.message : 'The image could not be read.'
    }
  }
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

watch(keepAspect, (enabled) => {
  if (enabled) syncHeightFromWidth()
})

watch([mode, width, height, percent, keepAspect, format], () => {
  if (file.value) scheduleResize()
})

onBeforeUnmount(() => {
  scheduleResize.cancel()
  resizeWorker?.dispose()
  setProcessed(null)
})

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString('en-US', { maximumFractionDigits: 1 })} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString('en-US', { maximumFractionDigits: 2 })} MB`
}

function formatDimensions(size: Size): string {
  return `${size.width.toLocaleString('en-US')} × ${size.height.toLocaleString('en-US')} px`
}

const summary = computed(() => {
  const current = file.value
  const result = processed.value
  if (!current || !result) return null

  const { output } = result
  const outputLabel = OUTPUT_FORMATS.find((item) => item.value === output.blob.type)?.label ?? output.blob.type
  const requestedLabel = OUTPUT_FORMATS.find((item) => item.value === format.value)?.label ?? ''

  return {
    items: [
      { label: 'Original', size: formatBytes(current.size), dimensions: formatDimensions({ width: output.sourceWidth, height: output.sourceHeight }) },
      { label: 'Output', size: formatBytes(output.blob.size), dimensions: formatDimensions(output) },
    ],
    formatWarning:
      output.blob.type !== format.value
        ? `This browser can't export to ${requestedLabel} yet, so the output was saved as ${outputLabel}.`
        : '',
    downloadName: buildOutputName(current.name, output.blob.type, `${output.width}x${output.height}`),
    url: result.url,
  }
})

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
        label="Drag and drop an image here, or click to browse"
        hint="JPEG, PNG, WebP, GIF, BMP, or AVIF up to 50 MB. Images are processed locally in your browser."
        @select="handleFileSelect"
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

        <div v-if="mode === 'pixels'" class="flex flex-col gap-2 sm:col-span-2">
          <span class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            New size
          </span>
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
                placeholder="Original"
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
                placeholder="Original"
                :aria-invalid="heightInvalid"
                :aria-describedby="inputError ? inputErrorId : undefined"
                :class="inputClass(heightInvalid)"
                @input="syncWidthFromHeight"
              />
            </div>
            <div class="flex items-center gap-2 pb-2">
              <input
                :id="keepAspectId"
                v-model="keepAspect"
                type="checkbox"
                class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              />
              <label :for="keepAspectId" class="text-sm text-stone-700 dark:text-stone-200">Lock aspect ratio</label>
            </div>
          </div>
        </div>

        <div v-else class="flex flex-col gap-2 sm:col-span-2">
          <label
            :for="percentId"
            class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400"
          >
            Scale (%)
          </label>
          <div class="flex flex-wrap items-center gap-2">
            <input
              :id="percentId"
              v-model.number="percent"
              type="number"
              :min="MIN_RESIZE_PERCENT"
              :max="MAX_RESIZE_PERCENT"
              step="1"
              inputmode="numeric"
              :aria-invalid="percentInvalid"
              :aria-describedby="inputError ? inputErrorId : undefined"
              :class="inputClass(percentInvalid)"
            />
            <button
              v-for="preset in PERCENT_PRESETS"
              :key="preset"
              type="button"
              :aria-pressed="percentValue === preset"
              :class="[
                'h-9 rounded-md border px-3 font-mono text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
                percentValue === preset
                  ? 'border-accent-600 bg-accent-50 text-accent-800 dark:border-accent-400 dark:bg-accent-950/50 dark:text-accent-200'
                  : 'border-stone-300 text-stone-700 hover:border-stone-900 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-400',
              ]"
              @click="percent = preset"
            >
              {{ preset }}%
            </button>
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-1">
        <p v-if="inputError" :id="inputErrorId" class="text-xs text-rose-700 dark:text-rose-400">
          {{ inputError }}
        </p>
        <p v-else-if="targetError" class="text-xs text-rose-700 dark:text-rose-400">{{ targetError }}</p>
        <div v-else-if="sourceSize && target" class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p class="font-mono text-sm text-stone-700 dark:text-stone-300">
            {{ formatDimensions(sourceSize) }}
            <i class="bi bi-arrow-right mx-1 text-stone-400" aria-hidden="true" />
            <span class="text-stone-950 dark:text-white">{{ formatDimensions(target) }}</span>
          </p>
          <button
            type="button"
            class="text-xs font-medium text-accent-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400"
            @click="resetToOriginal"
          >
            Reset to original size
          </button>
        </div>
        <p v-else class="text-xs text-stone-500 dark:text-stone-400">
          Choose an image first. Images can be scaled down or up.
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
        Resizing image...
      </p>

      <section v-if="summary" class="flex flex-col gap-4 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Result
        </h2>

        <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            v-for="item in summary.items"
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
          v-if="summary.formatWarning"
          class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
        >
          {{ summary.formatWarning }}
        </div>

        <div class="flex justify-center rounded-md border border-stone-200 bg-stone-100 p-3 dark:border-stone-800 dark:bg-stone-950">
          <img
            :src="summary.url"
            alt="Preview of the resized image"
            class="max-h-96 w-auto max-w-full object-contain"
          />
        </div>

        <a
          :href="summary.url"
          :download="summary.downloadName"
          class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 sm:w-fit"
        >
          <i class="bi bi-download leading-none" aria-hidden="true" />
          <span>Download {{ summary.downloadName }}</span>
        </a>
      </section>
    </div>
  </ToolLayout>
</template>
