<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import { decodeBase64, encodeBase64 } from '@/lib/base64'
import { debounce } from '@/lib/debounce'
import meta from './meta'

type Mode = 'encode' | 'decode'

const LARGE_INPUT_CHARS = 50_000
const LARGE_INPUT_DELAY_MS = 200

const mode = ref<Mode>('encode')
const input = ref('')
const output = ref('')
const error = ref('')

function process(): void {
  error.value = ''
  if (!input.value) {
    output.value = ''
    return
  }

  try {
    output.value =
      mode.value === 'encode' ? encodeBase64(input.value) : decodeBase64(input.value)
  } catch (err: unknown) {
    output.value = ''
    error.value = err instanceof Error ? err.message : 'Failed to process input.'
  }
}

const scheduleProcess = debounce(process, LARGE_INPUT_DELAY_MS)

function swap(): void {
  scheduleProcess.cancel()
  process()
  const previousOutput = output.value
  mode.value = mode.value === 'encode' ? 'decode' : 'encode'
  input.value = previousOutput
}

watch([input, mode], () => {
  if (input.value.length > LARGE_INPUT_CHARS) {
    scheduleProcess()
  } else {
    scheduleProcess.cancel()
    process()
  }
})

onBeforeUnmount(() => {
  scheduleProcess.cancel()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center gap-2">
        <div
          role="tablist"
          aria-label="Base64 mode"
          class="inline-flex rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'encode'"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition',
              mode === 'encode'
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="mode = 'encode'"
          >
            Encode
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'decode'"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition',
              mode === 'decode'
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="mode = 'decode'"
          >
            Decode
          </button>
        </div>

        <button
          type="button"
          :disabled="!output"
          class="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          @click="swap"
        >
          Swap Input & Output
        </button>
      </div>

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodeArea
          v-model="input"
          :label="mode === 'encode' ? 'Plain Text (UTF-8)' : 'Base64 String'"
          :placeholder="
            mode === 'encode'
              ? 'Type or paste text (emoji and UTF-8 characters supported)...'
              : 'Paste a Base64 string here...'
          "
          :rows="10"
          :error="Boolean(error)"
          allow-upload
        />
        <CodeArea
          v-model="output"
          :label="mode === 'encode' ? 'Base64 Output' : 'Text Output (UTF-8)'"
          placeholder="The converted result will appear here automatically..."
          :rows="10"
          readonly
          :download-filename="mode === 'encode' ? 'encoded-base64.txt' : 'decoded.txt'"
        />
      </div>
    </div>
  </ToolLayout>
</template>
