<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import { PBKDF2_ITERATIONS, decryptText, encryptText, isTextCryptoAvailable } from '@/lib/textCrypto'
import meta from './meta'

type Mode = 'encrypt' | 'decrypt'

const MIN_RECOMMENDED_PASSPHRASE = 12

const MODES: readonly { value: Mode; label: string }[] = [
  { value: 'encrypt', label: 'Enkripsi' },
  { value: 'decrypt', label: 'Dekripsi' },
]

const passphraseId = useId()
const passphraseHintId = useId()

const mode = ref<Mode>('encrypt')
const passphrase = ref('')
const showPassphrase = ref(false)
const input = ref('')
const output = ref('')
const error = ref('')
const processing = ref(false)

const available = isTextCryptoAvailable()
let requestCounter = 0

const weakPassphrase = computed(
  () => mode.value === 'encrypt' && passphrase.value.length > 0 && passphrase.value.length < MIN_RECOMMENDED_PASSPHRASE,
)
const canRun = computed(() => available && !processing.value && Boolean(input.value) && Boolean(passphrase.value))

watch([mode, passphrase, input], () => {
  requestCounter += 1
  processing.value = false
  output.value = ''
  error.value = ''
})

async function run(): Promise<void> {
  if (!canRun.value) return
  const token = ++requestCounter
  processing.value = true
  error.value = ''

  try {
    const result =
      mode.value === 'encrypt'
        ? await encryptText(input.value, passphrase.value)
        : await decryptText(input.value.trim(), passphrase.value)
    if (token === requestCounter) output.value = result
  } catch (err: unknown) {
    if (token === requestCounter) error.value = err instanceof Error ? err.message : 'Gagal memproses teks.'
  } finally {
    if (token === requestCounter) processing.value = false
  }
}

function swap(): void {
  const previousOutput = output.value
  mode.value = mode.value === 'encrypt' ? 'decrypt' : 'encrypt'
  input.value = previousOutput
}
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div
        v-if="!available"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        Browser ini tidak menyediakan Web Crypto API. Pastikan halaman dibuka lewat HTTPS dengan browser versi terbaru.
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div
          role="tablist"
          aria-label="Mode enkripsi"
          class="inline-flex rounded-md border border-stone-200 bg-stone-100 p-1 dark:border-stone-700 dark:bg-stone-800"
        >
          <button
            v-for="item in MODES"
            :key="item.value"
            type="button"
            role="tab"
            :aria-selected="mode === item.value"
            :class="[
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              mode === item.value
                ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-900 dark:text-white'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white',
            ]"
            @click="mode = item.value"
          >
            {{ item.label }}
          </button>
        </div>

        <button
          type="button"
          :disabled="!output"
          class="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          @click="swap"
        >
          Tukar Input & Hasil
        </button>
      </div>

      <div class="flex flex-col gap-2">
        <label :for="passphraseId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">Kata sandi</label>
        <div class="flex items-center gap-2">
          <input
            :id="passphraseId"
            v-model="passphrase"
            :type="showPassphrase ? 'text' : 'password'"
            autocomplete="off"
            spellcheck="false"
            :aria-describedby="passphraseHintId"
            class="h-10 min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-3 font-mono text-sm text-stone-900 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none sm:max-w-md dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:focus:border-accent-400"
          />
          <button
            type="button"
            :aria-pressed="showPassphrase"
            :aria-label="showPassphrase ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
            class="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-stone-300 text-stone-700 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-400"
            @click="showPassphrase = !showPassphrase"
          >
            <i :class="['bi leading-none', showPassphrase ? 'bi-eye-slash' : 'bi-eye']" aria-hidden="true" />
          </button>
        </div>
        <p
          :id="passphraseHintId"
          :class="['text-xs', weakPassphrase ? 'text-amber-700 dark:text-amber-400' : 'text-stone-500 dark:text-stone-400']"
        >
          <template v-if="weakPassphrase">
            Kata sandi pendek lebih mudah ditebak. Disarankan minimal {{ MIN_RECOMMENDED_PASSPHRASE }} karakter.
          </template>
          <template v-else>
            Kata sandi yang hilang tidak bisa dipulihkan, dan teks tidak akan bisa dibuka tanpa kata sandi yang sama.
          </template>
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodeArea
          v-model="input"
          :label="mode === 'encrypt' ? 'Teks asli' : 'Teks terenkripsi'"
          :placeholder="mode === 'encrypt' ? 'Ketik teks rahasia di sini...' : 'Tempel teks terenkripsi (Base64) di sini...'"
          :rows="10"
          :error="Boolean(error)"
          :show-copy="false"
        />
        <CodeArea
          v-model="output"
          :label="mode === 'encrypt' ? 'Hasil enkripsi' : 'Hasil dekripsi'"
          placeholder="Hasil akan muncul di sini..."
          :rows="10"
          readonly
        />
      </div>

      <div
        v-if="error"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ error }}
      </div>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          :disabled="!canRun"
          class="inline-flex h-10 items-center gap-2 rounded-md bg-accent-600 px-4 text-sm font-medium text-white transition hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50"
          @click="run"
        >
          <i :class="['bi leading-none', mode === 'encrypt' ? 'bi-lock' : 'bi-unlock']" aria-hidden="true" />
          {{ processing ? 'Memproses...' : mode === 'encrypt' ? 'Enkripsi' : 'Dekripsi' }}
        </button>
        <p class="text-xs text-stone-500 dark:text-stone-400">
          AES-256-GCM dengan kunci dari PBKDF2-SHA256 ({{ PBKDF2_ITERATIONS.toLocaleString('id-ID') }} iterasi).
          Teks dan kata sandi tidak dikirim ke mana pun.
        </p>
      </div>
    </div>
  </ToolLayout>
</template>
