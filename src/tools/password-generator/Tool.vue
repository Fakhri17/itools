<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  evaluatePasswordStrength,
  generatePassword,
  type PasswordOptions,
} from '@/lib/password'
import meta from './meta'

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
    error.value = err instanceof Error ? err.message : 'Gagal membuat kata sandi.'
  }
}

const strength = computed(() => evaluatePasswordStrength(password.value))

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
      return 'bg-slate-300 dark:bg-slate-700'
  }
})

watch(options, regenerate, { deep: true, immediate: true })
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div
        class="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p
            class="min-w-0 flex-1 break-all font-mono text-lg font-semibold text-slate-900 sm:text-xl dark:text-white"
          >
            {{ password || '—' }}
          </p>
          <div class="flex shrink-0 items-center gap-2">
            <CopyButton :text="password" size="md" />
            <button
              type="button"
              class="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
              @click="regenerate"
            >
              Buat Baru
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <div class="flex items-center justify-between text-xs">
            <span class="font-medium text-slate-600 dark:text-slate-300">
              Kekuatan: {{ strength.label }}
            </span>
            <span class="text-slate-500 dark:text-slate-400">
              ~{{ strength.entropyBits }} bit entropi
            </span>
          </div>
          <div class="grid grid-cols-4 gap-1.5" aria-hidden="true">
            <div
              v-for="segment in 4"
              :key="segment"
              :class="[
                'h-1.5 rounded-full transition-colors',
                segment <= strength.score ? strengthBarColor : 'bg-slate-200 dark:bg-slate-800',
              ]"
            />
          </div>
        </div>
      </div>

      <div
        v-if="error"
        role="alert"
        class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <div class="flex flex-col gap-4">
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between text-sm">
            <label for="password-length" class="font-medium text-slate-700 dark:text-slate-200">
              Panjang kata sandi
            </label>
            <span class="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
              {{ options.length }} karakter
            </span>
          </div>
          <input
            id="password-length"
            v-model.number="options.length"
            type="range"
            min="4"
            max="128"
            class="w-full accent-indigo-600"
          />
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label
            class="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-200"
          >
            <input
              v-model="options.lowercase"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Huruf kecil (a–z)</span>
          </label>

          <label
            class="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-200"
          >
            <input
              v-model="options.uppercase"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Huruf besar (A–Z)</span>
          </label>

          <label
            class="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-200"
          >
            <input
              v-model="options.numbers"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Angka (0–9)</span>
          </label>

          <label
            class="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-200"
          >
            <input
              v-model="options.symbols"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Simbol (!@#$%...)</span>
          </label>

          <label
            class="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-sm text-slate-700 sm:col-span-2 dark:border-slate-800 dark:text-slate-200"
          >
            <input
              v-model="options.excludeAmbiguous"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Hindari karakter mirip (i, l, 1, L, o, 0, O)</span>
          </label>
        </div>
      </div>
    </div>
  </ToolLayout>
</template>
