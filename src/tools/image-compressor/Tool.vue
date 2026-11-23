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

interface ProcessedImage {
  output: CompressResult
  requestedFormat: OutputFormat
  url: string
}

const MAX_DIMENSION = 16384
const PROCESS_DELAY_MS = 250

const qualityId = useId()
const widthId = useId()
const heightId = useId()
const dimensionErrorId = useId()

const file = ref<File | null>(null)
const format = ref<OutputFormat>('image/jpeg')
const quality = ref(80)
const maxWidth = ref<number | string>('')
const maxHeight = ref<number | string>('')
const processed = ref<ProcessedImage | null>(null)
const loading = ref(false)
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
    : `Lebar dan tinggi maksimum harus bilangan bulat 1–${MAX_DIMENSION.toLocaleString('id-ID')}.`,
)
const isLossy = computed(() => OUTPUT_FORMATS.find((item) => item.value === format.value)?.lossy ?? false)

function setProcessed(next: ProcessedImage | null): void {
  if (processed.value) URL.revokeObjectURL(processed.value.url)
  processed.value = next
}

async function runCompression(): Promise<void> {
  const current = file.value
  if (!current || dimensionError.value) return

  imageWorker?.cancel()
  const token = ++requestCounter
  const requestedFormat = format.value
  const request: CompressRequest = {
    file: current,
    options: {
      format: requestedFormat,
      quality: quality.value / 100,
      maxWidth: widthLimit.value.value,
      maxHeight: heightLimit.value.value,
    },
  }

  loading.value = true
  error.value = ''

  try {
    const output = imageWorker ? await imageWorker.run(request) : await compressImage(request)
    if (token === requestCounter) {
      setProcessed({ output, requestedFormat, url: URL.createObjectURL(output.blob) })
    }
  } catch (err: unknown) {
    if (isAbortError(err)) return
    if (token === requestCounter) {
      setProcessed(null)
      error.value = err instanceof Error ? err.message : 'Gagal memproses gambar.'
    }
  } finally {
    if (token === requestCounter) loading.value = false
  }
}

const scheduleCompression = debounce(() => void runCompression(), PROCESS_DELAY_MS)

function reset(): void {
  requestCounter += 1
  scheduleCompression.cancel()
  imageWorker?.cancel()
  file.value = null
  loading.value = false
  error.value = ''
  setProcessed(null)
}

function handleFileSelect(selected: File): void {
  reset()
  const validationError = validateInputFile(selected)
  if (validationError) {
    error.value = validationError
    return
  }
  file.value = selected
  void runCompression()
}

watch([format, quality, maxWidth, maxHeight], () => {
  if (file.value) scheduleCompression()
})

onBeforeUnmount(() => {
  scheduleCompression.cancel()
  imageWorker?.dispose()
  setProcessed(null)
})

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 })} KB`
  return `${(bytes / (1024 * 1024)).toLocaleString('id-ID', { maximumFractionDigits: 2 })} MB`
}

function formatDimensions(width: number, height: number): string {
  return `${width.toLocaleString('id-ID')} × ${height.toLocaleString('id-ID')} px`
}

const summary = computed(() => {
  const current = file.value
  const result = processed.value
  if (!current || !result) return null

  const { output, requestedFormat } = result
  const outputFormat = OUTPUT_FORMATS.find((item) => item.value === output.blob.type)
  const requestedLabel = OUTPUT_FORMATS.find((item) => item.value === requestedFormat)?.label ?? ''
  const change = ((output.blob.size - current.size) / current.size) * 100

  return {
    items: [
      { label: 'Asli', size: formatBytes(current.size), dimensions: formatDimensions(output.sourceWidth, output.sourceHeight) },
      { label: 'Hasil', size: formatBytes(output.blob.size), dimensions: formatDimensions(output.width, output.height) },
    ],
    changeText: `${change > 0 ? '+' : ''}${change.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`,
    grew: change > 0,
    formatWarning:
      output.blob.type !== requestedFormat
        ? `Browser ini belum mendukung ekspor ke ${requestedLabel}, jadi hasil disimpan sebagai ${outputFormat?.label ?? output.blob.type}.`
        : '',
    downloadName: buildOutputName(current.name, output.blob.type),
    url: result.url,
  }
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <FileDrop
        :accept="ACCEPTED_INPUT_TYPES.join(',')"
        label="Seret dan lepas gambar di sini, atau klik untuk memilih"
        hint="JPEG, PNG, WebP, GIF, BMP, atau AVIF hingga 50 MB. Gambar diproses secara lokal di browser."
        @select="handleFileSelect"
        @clear="reset"
      />

      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <fieldset class="flex flex-col gap-2">
          <legend class="mb-2 font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Format hasil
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
              Kualitas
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
            PNG bersifat lossless sehingga pengaturan kualitas tidak dipakai.
          </p>
        </div>

        <div class="flex flex-col gap-2 sm:col-span-2">
          <span class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Ukuran maksimum
          </span>
          <div class="flex flex-wrap items-end gap-4">
            <div class="flex flex-col gap-1.5">
              <label :for="widthId" class="text-sm font-medium text-stone-700 dark:text-stone-200">Lebar (px)</label>
              <input
                :id="widthId"
                v-model.number="maxWidth"
                type="number"
                min="1"
                :max="MAX_DIMENSION"
                step="1"
                inputmode="numeric"
                placeholder="Asli"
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
              <label :for="heightId" class="text-sm font-medium text-stone-700 dark:text-stone-200">Tinggi (px)</label>
              <input
                :id="heightId"
                v-model.number="maxHeight"
                type="number"
                min="1"
                :max="MAX_DIMENSION"
                step="1"
                inputmode="numeric"
                placeholder="Asli"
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
            Rasio gambar tetap dipertahankan. Kosongkan untuk memakai ukuran asli, dan gambar tidak akan diperbesar.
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
        Memproses gambar...
      </p>

      <section v-if="summary" class="flex flex-col gap-4 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Hasil
        </h2>

        <dl class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div
            v-for="item in summary.items"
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
            <dt class="text-xs font-semibold text-stone-600 dark:text-stone-300">Perubahan ukuran</dt>
            <dd
              :class="[
                'mt-1 font-mono text-lg font-medium tabular-nums',
                summary.grew ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400',
              ]"
            >
              {{ summary.changeText }}
            </dd>
          </div>
        </dl>

        <div
          v-if="summary.grew || summary.formatWarning"
          class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
        >
          <p v-if="summary.formatWarning">{{ summary.formatWarning }}</p>
          <p v-if="summary.grew">
            Hasil lebih besar dari file asli. Coba turunkan kualitas, pilih format lain, atau perkecil ukurannya.
          </p>
        </div>

        <div class="flex justify-center rounded-md border border-stone-200 bg-stone-100 p-3 dark:border-stone-800 dark:bg-stone-950">
          <img
            :src="summary.url"
            alt="Pratinjau gambar hasil kompresi"
            class="max-h-96 w-auto max-w-full object-contain"
          />
        </div>

        <a
          :href="summary.url"
          :download="summary.downloadName"
          class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 sm:w-fit"
        >
          <i class="bi bi-download leading-none" aria-hidden="true" />
          <span>Unduh {{ summary.downloadName }}</span>
        </a>
      </section>
    </div>
  </ToolLayout>
</template>
