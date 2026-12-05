<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const MIME_EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
  'text/plain': 'txt',
  'application/json': 'json',
}

const props = withDefaults(
  defineProps<{
    accept?: string
    label?: string
    hint?: string
    disabled?: boolean
    allowPaste?: boolean
    multiple?: boolean
  }>(),
  {
    accept: '',
    label: 'Drag and drop a file here, or click to browse',
    hint: 'Files are processed locally in your browser and never uploaded to a server.',
    disabled: false,
    allowPaste: true,
    multiple: false,
  },
)

const emit = defineEmits<{
  select: [file: File]
  'select-multiple': [files: File[]]
  clear: []
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
const selectedFiles = ref<File[]>([])

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
const pasteShortcut = isMac ? '⌘V' : 'Ctrl+V'

const singleSelectedFile = computed<File | null>(() =>
  selectedFiles.value.length === 1 ? (selectedFiles.value[0] ?? null) : null,
)

const totalSelectedSize = computed(() =>
  selectedFiles.value.reduce((sum, file) => sum + file.size, 0),
)

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tagName = target.tagName
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT'
}

function normalizePastedFile(file: File, index: number): File {
  if (file.name.trim().length > 0) return file
  const ext = MIME_EXTENSIONS[file.type]
  const baseName = file.type.startsWith('image/') ? 'pasted-image' : 'pasted-file'
  const suffix = index > 0 ? `-${index + 1}` : ''
  const filename = ext ? `${baseName}${suffix}.${ext}` : `${baseName}${suffix}`
  return new File([file], filename, { type: file.type, lastModified: Date.now() })
}

function extractClipboardFiles(clipboardData: DataTransfer | null): File[] {
  if (!clipboardData) return []
  const directFiles = Array.from(clipboardData.files)
  if (directFiles.length > 0) {
    return directFiles.map((file, index) => normalizePastedFile(file, index))
  }

  const files: File[] = []
  for (const item of Array.from(clipboardData.items)) {
    if (item.kind === 'file') {
      const file = item.getAsFile()
      if (file) {
        files.push(normalizePastedFile(file, files.length))
      }
    }
  }
  return files
}

function selectFiles(files: File[]): void {
  if (files.length === 0 || props.disabled) return

  if (!props.multiple) {
    const first = files[0]
    if (!first) return
    selectedFiles.value = [first]
    emit('select', first)
    emit('select-multiple', [first])
    return
  }

  selectedFiles.value = files
  emit('select-multiple', files)
  if (files.length === 1 && files[0]) {
    emit('select', files[0])
  }
}

function handleFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const files = input.files ? Array.from(input.files) : []
  input.value = ''
  selectFiles(files)
}

function handleDrop(event: DragEvent): void {
  isDragging.value = false
  if (props.disabled) return
  const files = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : []
  selectFiles(files)
}

function handleWindowPaste(event: ClipboardEvent): void {
  if (!props.allowPaste || props.disabled || isEditableTarget(event.target)) return
  const files = extractClipboardFiles(event.clipboardData)
  if (files.length === 0) return
  event.preventDefault()
  selectFiles(files)
}

function openPicker(): void {
  if (props.disabled) return
  inputRef.value?.click()
}

function clearFile(): void {
  selectedFiles.value = []
  if (inputRef.value) {
    inputRef.value.value = ''
  }
  emit('clear')
}

onMounted(() => {
  window.addEventListener('paste', handleWindowPaste)
})

onBeforeUnmount(() => {
  window.removeEventListener('paste', handleWindowPaste)
})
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
        :multiple="multiple"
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
      <p
        v-if="allowPaste"
        class="mt-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] text-stone-500 dark:text-stone-400"
      >
        <span>Or paste from clipboard</span>
        <kbd
          class="rounded border border-stone-300 bg-white px-1.5 py-0.5 text-[10px] text-stone-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
        >
          {{ pasteShortcut }}
        </kbd>
      </p>
    </div>

    <div
      v-if="singleSelectedFile"
      class="flex items-center justify-between gap-3 rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-sm dark:border-stone-700 dark:bg-stone-900"
    >
      <div class="flex min-w-0 items-center gap-3">
        <i class="bi bi-file-earmark text-lg leading-none text-stone-500" aria-hidden="true" />
        <div class="min-w-0">
          <p class="truncate font-medium text-stone-900 dark:text-stone-100">
            {{ singleSelectedFile.name }}
          </p>
          <p class="font-mono text-xs text-stone-500 dark:text-stone-400">
            {{ formatFileSize(singleSelectedFile.size) }}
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

    <div
      v-else-if="selectedFiles.length > 1"
      class="flex items-center justify-between gap-3 rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-sm dark:border-stone-700 dark:bg-stone-900"
    >
      <div class="flex min-w-0 items-center gap-3">
        <i class="bi bi-files text-lg leading-none text-stone-500" aria-hidden="true" />
        <div class="min-w-0">
          <p class="font-medium text-stone-900 dark:text-stone-100">
            {{ selectedFiles.length.toLocaleString('en-US') }} files selected
          </p>
          <p class="font-mono text-xs text-stone-500 dark:text-stone-400">
            Total {{ formatFileSize(totalSelectedSize) }}
          </p>
        </div>
      </div>
      <button
        type="button"
        class="inline-flex h-7 shrink-0 items-center rounded-md border border-stone-300 px-2.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-400"
        @click="clearFile"
      >
        Clear all
      </button>
    </div>
  </div>
</template>
