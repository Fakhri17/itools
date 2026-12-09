<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import FileDrop from '@/components/ui/FileDrop.vue'
import {
  ACCEPTED_INPUT_TYPES,
  OUTPUT_FORMATS,
  validateInputFile,
  type OutputFormat,
  type Size,
} from '@/lib/imageCompress'
import {
  clampCropRect,
  exportCroppedImage,
  fitAspectCrop,
  loadHtmlImage,
  renderTransformedCanvas,
  type CropRect,
  type RotationAngle,
} from '@/lib/imageTransform'
import meta from './meta'

type AspectPresetId = 'free' | '1:1' | '4:3' | '16:9' | '3:2' | '9:16'
type DragKind = 'move' | 'nw' | 'ne' | 'sw' | 'se'

const ASPECT_PRESETS: readonly { id: AspectPresetId; label: string; ratio: number | null }[] = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
]

const file = ref<File | null>(null)
const loadedImage = ref<HTMLImageElement | null>(null)
const transformedCanvas = ref<HTMLCanvasElement | null>(null)
const stagePreviewUrl = ref('')
const bounds = ref<Size>({ width: 0, height: 0 })

const rotation = ref<RotationAngle>(0)
const flipH = ref(false)
const flipV = ref(false)
const aspectPreset = ref<AspectPresetId>('free')
const format = ref<OutputFormat>('image/png')
const crop = reactive<CropRect>({ x: 0, y: 0, width: 0, height: 0 })

const stageRef = ref<HTMLElement | null>(null)
const exporting = ref(false)
const error = ref('')
const exported = ref<{ url: string; downloadName: string; width: number; height: number; size: number } | null>(null)

let activeDrag: {
  kind: DragKind
  startClientX: number
  startClientY: number
  startRect: CropRect
  scaleX: number
  scaleY: number
} | null = null

const activeAspectRatio = computed(
  () => ASPECT_PRESETS.find((item) => item.id === aspectPreset.value)?.ratio ?? null,
)

const cropOverlayStyle = computed(() => {
  if (bounds.value.width <= 0 || bounds.value.height <= 0) return {}
  return {
    left: `${(crop.x / bounds.value.width) * 100}%`,
    top: `${(crop.y / bounds.value.height) * 100}%`,
    width: `${(crop.width / bounds.value.width) * 100}%`,
    height: `${(crop.height / bounds.value.height) * 100}%`,
  }
})

function revokeExported(): void {
  if (exported.value) {
    URL.revokeObjectURL(exported.value.url)
    exported.value = null
  }
}

function revokeStageUrl(): void {
  if (stagePreviewUrl.value) {
    URL.revokeObjectURL(stagePreviewUrl.value)
    stagePreviewUrl.value = ''
  }
}

function setCrop(next: CropRect): void {
  const safe = clampCropRect(next, bounds.value)
  crop.x = safe.x
  crop.y = safe.y
  crop.width = safe.width
  crop.height = safe.height
}

async function rebuildTransformedStage(resetCrop = true): Promise<void> {
  const img = loadedImage.value
  if (!img) return

  revokeExported()
  const canvas = renderTransformedCanvas(img, rotation.value, flipH.value, flipV.value)
  transformedCanvas.value = canvas
  bounds.value = { width: canvas.width, height: canvas.height }

  if (resetCrop) {
    const ratio = activeAspectRatio.value
    if (ratio) {
      setCrop(fitAspectCrop(bounds.value, ratio))
    } else {
      setCrop({ x: 0, y: 0, width: canvas.width, height: canvas.height })
    }
  } else {
    setCrop(crop)
  }

  const previewBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((blob) => resolve(blob), 'image/png'),
  )
  revokeStageUrl()
  if (previewBlob) {
    stagePreviewUrl.value = URL.createObjectURL(previewBlob)
  }
}

function resetAll(): void {
  stopDrag()
  revokeExported()
  revokeStageUrl()
  file.value = null
  loadedImage.value = null
  transformedCanvas.value = null
  bounds.value = { width: 0, height: 0 }
  rotation.value = 0
  flipH.value = false
  flipV.value = false
  aspectPreset.value = 'free'
  error.value = ''
}

async function handleFileSelect(selected: File): Promise<void> {
  resetAll()
  const validationError = validateInputFile(selected)
  if (validationError) {
    error.value = validationError
    return
  }

  try {
    const img = await loadHtmlImage(selected)
    file.value = selected
    loadedImage.value = img
    format.value = OUTPUT_FORMATS.some((item) => item.value === selected.type)
      ? (selected.type as OutputFormat)
      : 'image/png'
    await rebuildTransformedStage(true)
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Failed to load image.'
  }
}

function rotateBy(delta: 90 | -90): void {
  rotation.value = (((rotation.value + delta) % 360) + 360) % 360 as RotationAngle
  void rebuildTransformedStage(true)
}

function toggleFlip(axis: 'h' | 'v'): void {
  if (axis === 'h') flipH.value = !flipH.value
  else flipV.value = !flipV.value
  void rebuildTransformedStage(false)
}

function selectAspect(id: AspectPresetId): void {
  aspectPreset.value = id
  const ratio = ASPECT_PRESETS.find((item) => item.id === id)?.ratio ?? null
  if (bounds.value.width > 0) {
    if (ratio) setCrop(fitAspectCrop(bounds.value, ratio))
    else setCrop({ x: 0, y: 0, width: bounds.value.width, height: bounds.value.height })
  }
  revokeExported()
}

function resetTransforms(): void {
  rotation.value = 0
  flipH.value = false
  flipV.value = false
  aspectPreset.value = 'free'
  void rebuildTransformedStage(true)
}

function startDrag(kind: DragKind, event: PointerEvent): void {
  const stage = stageRef.value
  if (!stage || bounds.value.width <= 0 || bounds.value.height <= 0) return

  const rect = stage.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return

  event.preventDefault()
  activeDrag = {
    kind,
    startClientX: event.clientX,
    startClientY: event.clientY,
    startRect: { x: crop.x, y: crop.y, width: crop.width, height: crop.height },
    scaleX: bounds.value.width / rect.width,
    scaleY: bounds.value.height / rect.height,
  }

  window.addEventListener('pointermove', handlePointerMove)
  window.addEventListener('pointerup', stopDrag)
}

function handlePointerMove(event: PointerEvent): void {
  if (!activeDrag) return
  const dx = Math.round((event.clientX - activeDrag.startClientX) * activeDrag.scaleX)
  const dy = Math.round((event.clientY - activeDrag.startClientY) * activeDrag.scaleY)
  const start = activeDrag.startRect
  const maxW = bounds.value.width
  const maxH = bounds.value.height
  const minSize = Math.min(20, maxW, maxH)
  const ratio = activeAspectRatio.value

  revokeExported()

  if (activeDrag.kind === 'move') {
    crop.x = Math.max(0, Math.min(maxW - start.width, start.x + dx))
    crop.y = Math.max(0, Math.min(maxH - start.height, start.y + dy))
    return
  }

  let left = start.x
  let top = start.y
  let right = start.x + start.width
  let bottom = start.y + start.height

  if (activeDrag.kind === 'nw' || activeDrag.kind === 'sw') {
    left = Math.max(0, Math.min(right - minSize, start.x + dx))
  } else {
    right = Math.min(maxW, Math.max(left + minSize, start.x + start.width + dx))
  }

  if (activeDrag.kind === 'nw' || activeDrag.kind === 'ne') {
    top = Math.max(0, Math.min(bottom - minSize, start.y + dy))
  } else {
    bottom = Math.min(maxH, Math.max(top + minSize, start.y + start.height + dy))
  }

  let nextW = right - left
  let nextH = bottom - top

  if (ratio) {
    nextH = Math.max(minSize, Math.round(nextW / ratio))
    if (activeDrag.kind === 'nw' || activeDrag.kind === 'ne') {
      top = bottom - nextH
      if (top < 0) {
        top = 0
        nextH = bottom
        nextW = Math.round(nextH * ratio)
        if (activeDrag.kind === 'nw') left = Math.max(0, right - nextW)
      }
    } else if (top + nextH > maxH) {
      nextH = maxH - top
      nextW = Math.round(nextH * ratio)
      if (activeDrag.kind === 'sw') left = Math.max(0, right - nextW)
    }
  }

  setCrop({ x: left, y: top, width: nextW, height: nextH })
}

function stopDrag(): void {
  activeDrag = null
  window.removeEventListener('pointermove', handlePointerMove)
  window.removeEventListener('pointerup', stopDrag)
}

function handleNumericChange(): void {
  setCrop(crop)
  revokeExported()
}

async function handleExport(): Promise<void> {
  if (!transformedCanvas.value || !file.value) return
  exporting.value = true
  error.value = ''
  try {
    const result = await exportCroppedImage(transformedCanvas.value, file.value.name, {
      crop: { x: crop.x, y: crop.y, width: crop.width, height: crop.height },
      format: format.value,
      quality: 0.92,
    })
    revokeExported()
    exported.value = {
      url: URL.createObjectURL(result.blob),
      downloadName: result.downloadName,
      width: result.width,
      height: result.height,
      size: result.blob.size,
    }
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Failed to export image.'
  } finally {
    exporting.value = false
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

onBeforeUnmount(() => {
  stopDrag()
  revokeExported()
  revokeStageUrl()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <FileDrop
        :accept="ACCEPTED_INPUT_TYPES.join(',')"
        label="Drag and drop an image here, or click to browse"
        hint="JPEG, PNG, WebP, GIF, BMP, or AVIF up to 50 MB. Processed locally in your browser."
        @select="handleFileSelect"
        @clear="resetAll"
      />

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <template v-if="stagePreviewUrl && bounds.width > 0">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="inline-flex h-9 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 text-xs font-medium text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400"
              @click="rotateBy(-90)"
            >
              <i class="bi bi-arrow-counterclockwise leading-none" aria-hidden="true" />
              <span>Rotate left</span>
            </button>
            <button
              type="button"
              class="inline-flex h-9 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 text-xs font-medium text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400"
              @click="rotateBy(90)"
            >
              <i class="bi bi-arrow-clockwise leading-none" aria-hidden="true" />
              <span>Rotate right</span>
            </button>
            <button
              type="button"
              :aria-pressed="flipH"
              :class="[
                'inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
                flipH
                  ? 'border-accent-600 bg-accent-50 text-accent-800 dark:border-accent-400 dark:bg-accent-950/50 dark:text-accent-200'
                  : 'border-stone-300 bg-white text-stone-800 hover:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400',
              ]"
              @click="toggleFlip('h')"
            >
              <i class="bi bi-symmetry-vertical leading-none" aria-hidden="true" />
              <span>Flip H</span>
            </button>
            <button
              type="button"
              :aria-pressed="flipV"
              :class="[
                'inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
                flipV
                  ? 'border-accent-600 bg-accent-50 text-accent-800 dark:border-accent-400 dark:bg-accent-950/50 dark:text-accent-200'
                  : 'border-stone-300 bg-white text-stone-800 hover:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400',
              ]"
              @click="toggleFlip('v')"
            >
              <i class="bi bi-symmetry-horizontal leading-none" aria-hidden="true" />
              <span>Flip V</span>
            </button>
          </div>

          <button
            type="button"
            class="rounded-md px-2.5 py-1.5 text-xs font-medium text-stone-600 underline decoration-stone-300 underline-offset-4 hover:text-accent-700 dark:text-stone-400 dark:decoration-stone-600 dark:hover:text-accent-400"
            @click="resetTransforms"
          >
            Reset transforms
          </button>
        </div>

        <div class="flex flex-col items-center gap-2 rounded-md border border-stone-200 bg-stone-100 p-4 dark:border-stone-800 dark:bg-stone-950">
          <div ref="stageRef" class="relative inline-block max-w-full overflow-hidden select-none touch-none">
            <img
              :src="stagePreviewUrl"
              alt="Crop workspace"
              draggable="false"
              class="block max-h-[28rem] w-auto max-w-full"
            />
            <div class="pointer-events-none absolute inset-0 bg-stone-950/45" />
            <div
              class="absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgba(12,10,9,0.45)]"
              :style="cropOverlayStyle"
              @pointerdown="startDrag('move', $event)"
            >
              <div class="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                <span v-for="cell in 9" :key="cell" class="border border-white/25" />
              </div>
              <button
                type="button"
                aria-label="Resize top-left corner"
                class="absolute -top-2 -left-2 size-4 cursor-nwse-resize rounded-sm border border-stone-950 bg-white"
                @pointerdown.stop="startDrag('nw', $event)"
              />
              <button
                type="button"
                aria-label="Resize top-right corner"
                class="absolute -top-2 -right-2 size-4 cursor-nesw-resize rounded-sm border border-stone-950 bg-white"
                @pointerdown.stop="startDrag('ne', $event)"
              />
              <button
                type="button"
                aria-label="Resize bottom-left corner"
                class="absolute -bottom-2 -left-2 size-4 cursor-nesw-resize rounded-sm border border-stone-950 bg-white"
                @pointerdown.stop="startDrag('sw', $event)"
              />
              <button
                type="button"
                aria-label="Resize bottom-right corner"
                class="absolute -right-2 -bottom-2 size-4 cursor-nwse-resize rounded-sm border border-stone-950 bg-white"
                @pointerdown.stop="startDrag('se', $event)"
              />
            </div>
          </div>
          <p class="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
            Selection: {{ crop.width }} &times; {{ crop.height }} px (from {{ bounds.width }} &times; {{ bounds.height }} px)
          </p>
        </div>

        <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <fieldset class="flex flex-col gap-2">
            <legend class="mb-2 font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Aspect ratio
            </legend>
            <div class="inline-flex w-fit flex-wrap rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800">
              <button
                v-for="preset in ASPECT_PRESETS"
                :key="preset.id"
                type="button"
                :aria-pressed="aspectPreset === preset.id"
                :class="[
                  'rounded-md px-2.5 py-1 font-mono text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
                  aspectPreset === preset.id
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
                ]"
                @click="selectAspect(preset.id)"
              >
                {{ preset.label }}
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
                  'rounded-md px-3 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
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

        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label class="flex flex-col gap-1">
            <span class="text-xs font-medium text-stone-600 dark:text-stone-400">X (px)</span>
            <input
              v-model.number="crop.x"
              type="number"
              min="0"
              :max="Math.max(0, bounds.width - 1)"
              class="rounded-md border border-stone-300 bg-white px-3 py-1.5 font-mono text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              @change="handleNumericChange"
            />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs font-medium text-stone-600 dark:text-stone-400">Y (px)</span>
            <input
              v-model.number="crop.y"
              type="number"
              min="0"
              :max="Math.max(0, bounds.height - 1)"
              class="rounded-md border border-stone-300 bg-white px-3 py-1.5 font-mono text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              @change="handleNumericChange"
            />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs font-medium text-stone-600 dark:text-stone-400">Width (px)</span>
            <input
              v-model.number="crop.width"
              type="number"
              min="1"
              :max="bounds.width"
              class="rounded-md border border-stone-300 bg-white px-3 py-1.5 font-mono text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              @change="handleNumericChange"
            />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs font-medium text-stone-600 dark:text-stone-400">Height (px)</span>
            <input
              v-model.number="crop.height"
              type="number"
              min="1"
              :max="bounds.height"
              class="rounded-md border border-stone-300 bg-white px-3 py-1.5 font-mono text-sm text-stone-900 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100"
              @change="handleNumericChange"
            />
          </label>
        </div>

        <button
          type="button"
          :disabled="exporting"
          class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:opacity-60 sm:w-fit"
          @click="handleExport"
        >
          <i class="bi bi-crop leading-none" aria-hidden="true" />
          <span>{{ exporting ? 'Exporting...' : 'Crop & Export' }}</span>
        </button>

        <section
          v-if="exported"
          class="flex flex-col gap-4 border-t border-stone-300/80 pt-5 dark:border-stone-800"
        >
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Result
          </h2>

          <div class="flex justify-center rounded-md border border-stone-200 bg-stone-100 p-3 dark:border-stone-800 dark:bg-stone-950">
            <img
              :src="exported.url"
              alt="Cropped image preview"
              class="max-h-80 w-auto max-w-full object-contain"
            />
          </div>

          <p class="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
            {{ exported.width.toLocaleString('en-US') }} &times; {{ exported.height.toLocaleString('en-US') }} px
            &middot; {{ formatBytes(exported.size) }}
          </p>

          <a
            :href="exported.url"
            :download="exported.downloadName"
            class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 sm:w-fit"
          >
            <i class="bi bi-download leading-none" aria-hidden="true" />
            <span>Download {{ exported.downloadName }}</span>
          </a>
        </section>
      </template>
    </div>
  </ToolLayout>
</template>
