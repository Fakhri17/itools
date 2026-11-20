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
    label: 'Seret dan lepas file di sini, atau klik untuk memilih',
    hint: 'File diproses secara lokal di browser dan tidak diunggah ke server.',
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
        'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
        disabled ? 'cursor-not-allowed opacity-60' : '',
        isDragging
          ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/30'
          : 'border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-indigo-500',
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
      <svg
        class="mb-2 h-8 w-8 text-slate-400 dark:text-slate-500"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        aria-hidden="true"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z"
        />
      </svg>
      <p class="text-sm font-medium text-slate-700 dark:text-slate-200">{{ label }}</p>
      <p v-if="hint" class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ hint }}</p>
    </div>

    <div
      v-if="selectedFile"
      class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
    >
      <div class="min-w-0">
        <p class="truncate font-medium text-slate-800 dark:text-slate-100">
          {{ selectedFile.name }}
        </p>
        <p class="text-xs text-slate-500 dark:text-slate-400">
          {{ formatFileSize(selectedFile.size) }}
        </p>
      </div>
      <button
        type="button"
        class="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        @click="clearFile"
      >
        Hapus
      </button>
    </div>
  </div>
</template>
