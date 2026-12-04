<script setup lang="ts">
import { ref } from 'vue'

const props = withDefaults(
  defineProps<{
    accept?: string
    label?: string
    hint?: string
    disabled?: boolean
  }>(),
  {
    accept: '',
    label: 'Drag and drop a file here, or click to browse',
    hint: 'Files are processed locally in your browser and never uploaded to a server.',
    disabled: false,
  },
)

const emit = defineEmits<{
  select: [file: File]
  clear: []
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
const selectedFile = ref<File | null>(null)

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function selectFile(file: File | undefined): void {
  if (!file || props.disabled) return
  selectedFile.value = file
  emit('select', file)
}

function handleFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  selectFile(input.files?.[0])
}

function handleDrop(event: DragEvent): void {
  isDragging.value = false
  if (props.disabled) return
  selectFile(event.dataTransfer?.files[0])
}

function openPicker(): void {
  if (props.disabled) return
  inputRef.value?.click()
}

function clearFile(): void {
  selectedFile.value = null
  if (inputRef.value) {
    inputRef.value.value = ''
  }
  emit('clear')
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div
      role="button"
      tabindex="0"
      :aria-disabled="disabled"
      :class="[
        'flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
        disabled ? 'cursor-not-allowed opacity-60' : '',
        isDragging
          ? 'border-accent-600 bg-accent-50 dark:border-accent-400 dark:bg-accent-950/30'
          : 'border-stone-400 bg-stone-50 hover:border-stone-900 dark:border-stone-600 dark:bg-stone-950/50 dark:hover:border-stone-300',
      ]"
      @click="openPicker"
      @keydown.enter.prevent="openPicker"
      @keydown.space.prevent="openPicker"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="handleDrop"
    >
      <input
        ref="inputRef"
        type="file"
        :accept="accept"
        :disabled="disabled"
        class="hidden"
        @change="handleFileChange"
      />
      <i
        :class="[
          'bi bi-upload mb-3 text-2xl leading-none',
          isDragging ? 'text-accent-600 dark:text-accent-400' : 'text-stone-500 dark:text-stone-400',
        ]"
        aria-hidden="true"
      />
      <p class="text-sm font-semibold text-stone-800 dark:text-stone-100">{{ label }}</p>
      <p v-if="hint" class="mt-1 text-xs text-stone-500 dark:text-stone-400">{{ hint }}</p>
    </div>

    <div
      v-if="selectedFile"
      class="flex items-center justify-between gap-3 rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-sm dark:border-stone-700 dark:bg-stone-900"
    >
      <div class="flex min-w-0 items-center gap-3">
        <i class="bi bi-file-earmark text-lg leading-none text-stone-500" aria-hidden="true" />
        <div class="min-w-0">
          <p class="truncate font-medium text-stone-900 dark:text-stone-100">
            {{ selectedFile.name }}
          </p>
          <p class="font-mono text-xs text-stone-500 dark:text-stone-400">
            {{ formatFileSize(selectedFile.size) }}
          </p>
        </div>
      </div>
      <button
        type="button"
        class="inline-flex h-7 shrink-0 items-center rounded-md border border-stone-300 px-2.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-400"
        @click="clearFile"
      >
        Remove
      </button>
    </div>
  </div>
</template>
