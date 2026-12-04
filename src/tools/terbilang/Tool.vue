<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  formatIndonesianNumber,
  formatNumberInput,
  parseIndonesianNumber,
  toTerbilang,
  type TerbilangCase,
} from '@/lib/terbilang'
import meta from './meta'

const CASES: readonly { value: TerbilangCase; label: string }[] = [
  { value: 'sentence', label: 'Sentence case' },
  { value: 'title', label: 'Title Case' },
  { value: 'lower', label: 'lowercase' },
  { value: 'upper', label: 'UPPERCASE' },
]

const inputId = useId()
const currencyId = useId()
const messageId = useId()

const input = ref('1.250.000')
const currency = ref(true)
const letterCase = ref<TerbilangCase>('sentence')

const KEPT_CHAR = /[\d,-]/

function countKept(text: string): number {
  return Array.from(text).filter((char) => KEPT_CHAR.test(char)).length
}

function caretAfterKept(text: string, kept: number): number {
  let seen = 0
  for (let i = 0; i < text.length; i++) {
    if (seen >= kept) return i
    if (KEPT_CHAR.test(text.charAt(i))) seen++
  }
  return text.length
}

function onInput(event: Event): void {
  const target = event.target as HTMLInputElement
  const caret = target.selectionStart ?? target.value.length
  const keptBeforeCaret = countKept(target.value.slice(0, caret))
  const formatted = formatNumberInput(target.value)

  input.value = formatted
  target.value = formatted
  const position = caretAfterKept(formatted, keptBeforeCaret)
  target.setSelectionRange(position, position)
}

const result = computed<{ ok: true; text: string; normalized: string } | { ok: false; error: string } | null>(() => {
  if (!/\d/.test(input.value)) return null
  try {
    return {
      ok: true,
      text: toTerbilang(input.value, { currency: currency.value, letterCase: letterCase.value }),
      normalized: formatIndonesianNumber(parseIndonesianNumber(input.value)),
    }
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid number.' }
  }
})

const invalid = computed(() => result.value?.ok === false)
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div class="flex flex-col gap-1.5">
        <label :for="inputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">Number</label>
        <input
          :id="inputId"
          :value="input"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          spellcheck="false"
          placeholder="Example: 1.250.000 or 75000,50"
          :aria-invalid="invalid"
          :aria-describedby="messageId"
          :class="[
            'h-11 w-full max-w-md rounded-md border bg-white px-3.5 font-mono text-base text-stone-900 placeholder:text-stone-400 focus:ring-3 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
            invalid
              ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15'
              : 'border-stone-300 focus:border-accent-600 focus:ring-accent-500/15 dark:border-stone-700 dark:focus:border-accent-400',
          ]"
          @input="onInput"
        />
        <p v-if="result && !result.ok" :id="messageId" role="alert" class="text-xs text-rose-700 dark:text-rose-400">
          {{ result.error }}
        </p>
        <p v-else :id="messageId" class="text-xs text-stone-500 dark:text-stone-400">
          Digits only. Dots are added automatically as thousands separators; use a comma for decimals (Indonesian format).
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div
          role="group"
          aria-label="Letter case"
          class="inline-flex flex-wrap rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            v-for="option in CASES"
            :key="option.value"
            type="button"
            :aria-pressed="letterCase === option.value"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              letterCase === option.value
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="letterCase = option.value"
          >
            {{ option.label }}
          </button>
        </div>

        <div class="flex items-center gap-2">
          <input
            :id="currencyId"
            v-model="currency"
            type="checkbox"
            class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
          />
          <label :for="currencyId" class="text-sm text-stone-700 dark:text-stone-200">Add "rupiah"</label>
        </div>
      </div>

      <div
        v-if="result?.ok"
        class="flex flex-col gap-3 rounded-md border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950/60"
        aria-live="polite"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            {{ result.normalized }}
          </span>
          <CopyButton :text="result.text" size="md" />
        </div>
        <p class="text-lg leading-relaxed font-medium text-stone-900 sm:text-xl dark:text-white">
          {{ result.text }}
        </p>
      </div>
    </div>
  </ToolLayout>
</template>
