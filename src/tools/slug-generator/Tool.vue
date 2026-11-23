<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import { debounce } from '@/lib/debounce'
import { slugifyLines, type SlugSeparator } from '@/lib/slug'
import meta from './meta'

const LARGE_INPUT_CHARS = 50_000
const LARGE_INPUT_DELAY_MS = 200
const MAX_SLUG_LENGTH = 500

const SEPARATORS: readonly { value: SlugSeparator; label: string }[] = [
  { value: '-', label: 'Strip (-)' },
  { value: '_', label: 'Garis bawah (_)' },
  { value: '.', label: 'Titik (.)' },
]

const lowercaseId = useId()
const maxLengthId = useId()

const input = ref('')
const output = ref('')
const separator = ref<SlugSeparator>('-')
const lowercase = ref(true)
const maxLength = ref<number | string>('')

const maxLengthValue = computed(() => {
  if (maxLength.value === '') return null
  const value = Number(maxLength.value)
  return Number.isInteger(value) && value >= 1 && value <= MAX_SLUG_LENGTH ? value : null
})
const maxLengthInvalid = computed(() => maxLength.value !== '' && maxLengthValue.value === null)

function update(): void {
  output.value = slugifyLines(input.value, {
    separator: separator.value,
    lowercase: lowercase.value,
    maxLength: maxLengthValue.value,
  })
}

const scheduleUpdate = debounce(update, LARGE_INPUT_DELAY_MS)

watch([input, separator, lowercase, maxLengthValue], () => {
  if (input.value.length > LARGE_INPUT_CHARS) {
    scheduleUpdate()
  } else {
    scheduleUpdate.cancel()
    update()
  }
})

onBeforeUnmount(() => {
  scheduleUpdate.cancel()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div
          role="group"
          aria-label="Pemisah"
          class="inline-flex flex-wrap rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            v-for="option in SEPARATORS"
            :key="option.value"
            type="button"
            :aria-pressed="separator === option.value"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              separator === option.value
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="separator = option.value"
          >
            {{ option.label }}
          </button>
        </div>

        <div class="flex items-center gap-2">
          <input :id="lowercaseId" v-model="lowercase" type="checkbox" class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500" />
          <label :for="lowercaseId" class="text-sm text-stone-700 dark:text-stone-200">Huruf kecil semua</label>
        </div>

        <div class="flex items-center gap-2">
          <label :for="maxLengthId" class="text-sm text-stone-700 dark:text-stone-200">Panjang maksimum</label>
          <input
            :id="maxLengthId"
            v-model.number="maxLength"
            type="number"
            min="1"
            :max="MAX_SLUG_LENGTH"
            step="1"
            inputmode="numeric"
            placeholder="Bebas"
            :aria-invalid="maxLengthInvalid"
            :class="[
              'h-9 w-24 rounded-md border bg-white px-3 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
              maxLengthInvalid
                ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/20'
                : 'border-stone-200 focus:border-accent-500 focus:ring-accent-500/20 dark:border-stone-700',
            ]"
          />
        </div>
      </div>

      <p v-if="maxLengthInvalid" class="-mt-2 text-xs text-rose-700 dark:text-rose-400">
        Panjang maksimum harus bilangan bulat 1–{{ MAX_SLUG_LENGTH }}.
      </p>
      <p v-else class="-mt-2 text-xs text-stone-500 dark:text-stone-400">
        Setiap baris menjadi satu slug. Huruf beraksen diubah ke huruf dasar dan &amp; menjadi "dan".
      </p>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodeArea
          v-model="input"
          label="Teks"
          placeholder="Contoh: 10 Tips Belajar Vue 3 & TypeScript untuk Pemula!"
          :rows="10"
          :show-copy="false"
        />
        <CodeArea v-model="output" label="Slug" placeholder="10-tips-belajar-vue-3-dan-typescript-untuk-pemula" :rows="10" readonly />
      </div>
    </div>
  </ToolLayout>
</template>
