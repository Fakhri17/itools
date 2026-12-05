<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import CopyButton from './CopyButton.vue'

const DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024

const props = withDefaults(
  defineProps<{
    modelValue: string
    label?: string
    placeholder?: string
    readonly?: boolean
    rows?: number
    error?: boolean
    showClear?: boolean
    showCopy?: boolean
    allowUpload?: boolean
    uploadAccept?: string
    maxUploadBytes?: number
    downloadFilename?: string
    downloadMime?: string
  }>(),
  {
    label: '',
    placeholder: '',
    readonly: false,
    rows: 8,
    error: false,
    showClear: true,
    showCopy: true,
    allowUpload: false,
    uploadAccept: '.txt,.json,.csv,.tsv,.md,.xml,.html,.htm,.css,.js,.ts,.log,text/*',
    maxUploadBytes: DEFAULT_MAX_UPLOAD_BYTES,
    downloadFilename: '',
    downloadMime: 'text/plain;charset=utf-8',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  clear: []
  upload: [file: File]
}>()

const textareaId = useId()
const fileInputRef = ref<HTMLInputElement | null>(null)
const isDraggingFile = ref(false)
const uploadError = ref('')

const charCount = computed(() => props.modelValue.length)

const lineCount = computed(() => {
  const value = props.modelValue
  if (value.length === 0) return 0
  let count = 1
  let index = value.indexOf('\n')
  while (index !== -1) {
    count += 1
    index = value.indexOf('\n', index + 1)
  }
  return count
})

const canUpload = computed(() => props.allowUpload && !props.readonly)
const canDownload = computed(() => props.downloadFilename.trim().length > 0)

function formatMaxSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024).toLocaleString('en-US')} KB`
  }
  return `${(bytes / (1024 * 1024)).toLocaleString('en-US', { maximumFractionDigits: 1 })} MB`
}

function onInput(event: Event): void {
  uploadError.value = ''
  const target = event.target as HTMLTextAreaElement
  emit('update:modelValue', target.value)
}

function handleClear(): void {
  uploadError.value = ''
  emit('update:modelValue', '')
  emit('clear')
}

function openFilePicker(): void {
  if (!canUpload.value) return
  fileInputRef.value?.click()
}

async function loadTextFile(file: File | undefined): Promise<void> {
  if (!file || !canUpload.value) return

  uploadError.value = ''
  if (file.size > props.maxUploadBytes) {
    uploadError.value = `File is too large. Maximum size is ${formatMaxSize(props.maxUploadBytes)}.`
    return
  }

  try {
    const text = await file.text()
    emit('update:modelValue', text)
    emit('upload', file)
  } catch {
    uploadError.value = 'Could not read the selected file.'
  }
}

function handleFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  void loadTextFile(file)
}

function hasDraggedFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files')
}

function handleDragOver(event: DragEvent): void {
  if (!canUpload.value || !hasDraggedFiles(event)) return
  event.preventDefault()
  isDraggingFile.value = true
}

function handleDragLeave(): void {
  isDraggingFile.value = false
}

function handleDrop(event: DragEvent): void {
  if (!canUpload.value || !hasDraggedFiles(event)) return
  event.preventDefault()
  isDraggingFile.value = false
  void loadTextFile(event.dataTransfer?.files[0])
}

function handleDownload(): void {
  const filename = props.downloadFilename.trim()
  if (!filename || !props.modelValue) return

  const blob = new Blob([props.modelValue], { type: props.downloadMime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <label
        v-if="label"
        :for="textareaId"
        class="text-sm font-semibold text-stone-800 dark:text-stone-200"
      >
        {{ label }}
      </label>
      <div class="ml-auto flex flex-wrap items-center gap-1.5">
        <span class="mr-1 font-mono text-xs tabular-nums text-stone-500 dark:text-stone-400">
          {{ lineCount.toLocaleString('en-US') }} {{ lineCount === 1 ? 'line' : 'lines' }}
          &middot;
          {{ charCount.toLocaleString('en-US') }} {{ charCount === 1 ? 'char' : 'chars' }}
        </span>

        <template v-if="canUpload">
          <input
            ref="fileInputRef"
            type="file"
            :accept="uploadAccept"
            class="hidden"
            @change="handleFileChange"
          />
          <button
            type="button"
            class="inline-flex h-7 items-center gap-1.5 rounded-md border border-accent-300 bg-accent-50 px-2.5 text-xs font-semibold text-accent-800 transition-colors hover:border-accent-500 hover:bg-accent-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-accent-800 dark:bg-accent-950/60 dark:text-accent-300 dark:hover:border-accent-600 dark:hover:bg-accent-950"
            @click="openFilePicker"
          >
            <i class="bi bi-upload shrink-0 leading-none" aria-hidden="true" />
            <span>Open file</span>
          </button>
        </template>

        <CopyButton v-if="showCopy" :text="modelValue" />

        <button
          v-if="canDownload"
          type="button"
          :disabled="!modelValue"
          class="inline-flex h-7 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-2.5 text-xs font-medium text-stone-800 transition-colors enabled:border-accent-300 enabled:bg-accent-50 enabled:font-semibold enabled:text-accent-800 enabled:hover:border-accent-500 enabled:hover:bg-accent-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:enabled:border-accent-800 dark:enabled:bg-accent-950/60 dark:enabled:text-accent-300 dark:enabled:hover:border-accent-600 dark:enabled:hover:bg-accent-950"
          @click="handleDownload"
        >
          <i class="bi bi-download shrink-0 leading-none" aria-hidden="true" />
          <span>Download</span>
        </button>

        <button
          v-if="showClear && !readonly"
          type="button"
          :disabled="!modelValue"
          class="inline-flex h-7 items-center rounded-md border border-stone-300 bg-white px-2.5 text-xs font-medium text-stone-800 transition-colors enabled:hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:enabled:hover:border-stone-400"
          @click="handleClear"
        >
          Clear
        </button>
      </div>
    </div>
    <textarea
      :id="textareaId"
      :value="modelValue"
      :placeholder="placeholder"
      :readonly="readonly"
      :rows="rows"
      spellcheck="false"
      :class="[
        'w-full rounded-md border p-3.5 font-mono text-[13px] leading-relaxed text-stone-900 transition placeholder:text-stone-400 focus:ring-3 focus:outline-none dark:text-stone-100 dark:placeholder:text-stone-500',
        readonly ? 'bg-stone-50 dark:bg-stone-950/50' : 'bg-white dark:bg-stone-950',
        isDraggingFile
          ? 'border-accent-600 bg-accent-50/40 dark:border-accent-400 dark:bg-accent-950/20'
          : error || uploadError
            ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15'
            : 'border-stone-300 focus:border-accent-600 focus:ring-accent-500/15 dark:border-stone-700 dark:focus:border-accent-400',
      ]"
      @input="onInput"
      @dragover="handleDragOver"
      @dragleave="handleDragLeave"
      @drop="handleDrop"
    />
    <p v-if="uploadError" role="alert" class="text-xs text-rose-700 dark:text-rose-400">
      {{ uploadError }}
    </p>
  </div>
</template>
