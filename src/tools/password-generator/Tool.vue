<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  evaluatePasswordStrength,
  generatePassword,
  getCharacterPoolSize,
  type PasswordOptions,
} from '@/lib/password'
import meta from './meta'

const LENGTH_OPTIONS = [16, 20, 24] as const

const options = reactive<PasswordOptions>({
  length: 16,
  lowercase: true,
  uppercase: true,
  numbers: true,
  symbols: true,
  excludeAmbiguous: false,
})

const password = ref('')
const error = ref('')

function regenerate(): void {
  error.value = ''
  try {
    password.value = generatePassword(options)
  } catch (err: unknown) {
    password.value = ''
    error.value = err instanceof Error ? err.message : 'Failed to generate a password.'
  }
}

const strength = computed(() =>
  evaluatePasswordStrength(password.value, getCharacterPoolSize(options)),
)

const strengthBarColor = computed(() => {
  switch (strength.value.score) {
    case 1:
      return 'bg-rose-500'
    case 2:
      return 'bg-amber-500'
    case 3:
      return 'bg-emerald-500'
    case 4:
      return 'bg-teal-500'
    default:
      return 'bg-stone-300 dark:bg-stone-700'
  }
})

watch(options, regenerate, { deep: true, immediate: true })
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div
        class="flex flex-col gap-3 rounded-md border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950/60"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p
            class="min-w-0 flex-1 break-all font-mono text-lg font-semibold text-stone-900 sm:text-xl dark:text-white"
          >
            {{ password || '—' }}
          </p>
          <div class="flex shrink-0 items-center gap-2">
            <CopyButton :text="password" size="md" />
            <button
              type="button"
              class="rounded-md bg-accent-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
              @click="regenerate"
            >
              Regenerate
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <div class="flex items-center justify-between text-xs">
            <span class="font-medium text-stone-600 dark:text-stone-300">
              Kekuatan: {{ strength.label }}
            </span>
            <span class="text-stone-500 dark:text-stone-400">
              ~{{ strength.entropyBits }} bits of entropy
            </span>
          </div>
          <div class="grid grid-cols-4 gap-1.5" aria-hidden="true">
            <div
              v-for="segment in 4"
              :key="segment"
              :class="[
                'h-1.5 rounded-full transition-colors',
                segment <= strength.score ? strengthBarColor : 'bg-stone-200 dark:bg-stone-800',
              ]"
            />
          </div>
        </div>
      </div>

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <div class="flex flex-col gap-4">
        <fieldset class="flex flex-col gap-2">
          <legend class="mb-2 text-sm font-medium text-stone-700 dark:text-stone-200">
            Password length
          </legend>
          <div class="grid grid-cols-3 gap-2 sm:max-w-sm">
            <label v-for="length in LENGTH_OPTIONS" :key="length" class="cursor-pointer">
              <input
                v-model="options.length"
                type="radio"
                name="password-length"
                :value="length"
                class="peer sr-only"
              />
              <span
                class="flex h-10 items-center justify-center rounded-md border border-stone-300 text-sm font-medium text-stone-700 transition-colors peer-checked:border-accent-600 peer-checked:bg-accent-50 peer-checked:text-accent-800 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-500 hover:border-stone-900 dark:border-stone-700 dark:text-stone-200 dark:peer-checked:border-accent-400 dark:peer-checked:bg-accent-950/50 dark:peer-checked:text-accent-200 dark:hover:border-stone-400"
              >
                <span class="font-mono">{{ length }}</span>&nbsp;characters
              </span>
            </label>
          </div>
        </fieldset>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label
            class="flex items-center gap-2.5 rounded-md border border-stone-200 p-3 text-sm text-stone-700 dark:border-stone-800 dark:text-stone-200"
          >
            <input
              v-model="options.lowercase"
              type="checkbox"
              class="h-4 w-4 rounded border-stone-300 text-accent-600 focus:ring-accent-500"
            />
            <span>Lowercase (a–z)</span>
          </label>

          <label
            class="flex items-center gap-2.5 rounded-md border border-stone-200 p-3 text-sm text-stone-700 dark:border-stone-800 dark:text-stone-200"
          >
            <input
              v-model="options.uppercase"
              type="checkbox"
              class="h-4 w-4 rounded border-stone-300 text-accent-600 focus:ring-accent-500"
            />
            <span>Uppercase (A–Z)</span>
          </label>

          <label
            class="flex items-center gap-2.5 rounded-md border border-stone-200 p-3 text-sm text-stone-700 dark:border-stone-800 dark:text-stone-200"
          >
            <input
              v-model="options.numbers"
              type="checkbox"
              class="h-4 w-4 rounded border-stone-300 text-accent-600 focus:ring-accent-500"
            />
            <span>Numbers (0–9)</span>
          </label>

          <label
            class="flex items-center gap-2.5 rounded-md border border-stone-200 p-3 text-sm text-stone-700 dark:border-stone-800 dark:text-stone-200"
          >
            <input
              v-model="options.symbols"
              type="checkbox"
              class="h-4 w-4 rounded border-stone-300 text-accent-600 focus:ring-accent-500"
            />
            <span>Symbols (!@#$%...)</span>
          </label>

          <label
            class="flex items-center gap-2.5 rounded-md border border-stone-200 p-3 text-sm text-stone-700 sm:col-span-2 dark:border-stone-800 dark:text-stone-200"
          >
            <input
              v-model="options.excludeAmbiguous"
              type="checkbox"
              class="h-4 w-4 rounded border-stone-300 text-accent-600 focus:ring-accent-500"
            />
            <span>Avoid look-alike characters (i, l, 1, L, o, 0, O)</span>
          </label>
        </div>
      </div>
    </div>
  </ToolLayout>
</template>
