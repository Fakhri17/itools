<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import { debounce } from '@/lib/debounce'
import {
  MAX_REPORTED_MATCHES,
  REGEX_FLAGS,
  buildFlags,
  buildHighlightSegments,
  type RegexFlag,
  type RegexTask,
  type RegexTaskResult,
} from '@/lib/regexTester'
import { createWorkerClient, isAbortError } from '@/lib/workerClient'
import meta from './meta'

const RUN_DELAY_MS = 150
const REGEX_TIMEOUT_MS = 2000

const SAMPLE_PATTERN = '(?<user>[\\w.+-]+)@(?<domain>[\\w-]+(?:\\.[\\w-]+)+)'
const SAMPLE_TEXT = `Hubungi tim kami:
budi.santoso@contoh.co.id (penjualan)
siti+promo@toko-online.com (pemasaran)
alamat-salah@ (bukan email)`
const SAMPLE_REPLACEMENT = '$<user> [at] $<domain>'

const CHEATSHEET: readonly { token: string; meaning: string }[] = [
  { token: '.', meaning: 'Karakter apa saja kecuali baris baru' },
  { token: '\\d  \\w  \\s', meaning: 'Digit, huruf/angka/_, spasi' },
  { token: '\\D  \\W  \\S', meaning: 'Kebalikan dari \\d, \\w, \\s' },
  { token: '[abc]  [^abc]', meaning: 'Salah satu / bukan salah satu karakter' },
  { token: '^  $', meaning: 'Awal dan akhir teks (atau baris dengan flag m)' },
  { token: '\\b', meaning: 'Batas kata' },
  { token: '*  +  ?', meaning: '0 atau lebih, 1 atau lebih, 0 atau 1' },
  { token: '{n,m}', meaning: 'Minimal n, maksimal m kali' },
  { token: '(...)  (?:...)', meaning: 'Grup yang ditangkap / tidak ditangkap' },
  { token: '(?<nama>...)', meaning: 'Grup bernama, dipakai dengan $<nama>' },
  { token: 'a|b', meaning: 'a atau b' },
  { token: '(?=...)  (?!...)', meaning: 'Lookahead positif / negatif' },
  { token: '$1  $&', meaning: 'Di teks pengganti: grup ke-1, seluruh kecocokan' },
]

const MARK_CLASS = [
  'bg-accent-200 text-stone-950 dark:bg-accent-500/40 dark:text-white',
  'bg-accent-300 text-stone-950 dark:bg-accent-400/55 dark:text-white',
]

const patternInputId = useId()
const replacementInputId = useId()

const pattern = ref('')
const text = ref('')
const replaceEnabled = ref(false)
const replacement = ref('')
const selectedFlags = reactive(new Set<RegexFlag>(['g']))

const result = ref<RegexTaskResult | null>(null)
const resultText = ref('')
const processing = ref(false)

const flags = computed(() => buildFlags(selectedFlags))

const regexWorker = createWorkerClient<RegexTask, RegexTaskResult>(
  () => new Worker(new URL('./regex.worker.ts', import.meta.url), { type: 'module' }),
)

let requestCounter = 0

async function execute(): Promise<void> {
  const request = ++requestCounter
  regexWorker.cancel()

  if (!pattern.value) {
    result.value = null
    processing.value = false
    return
  }

  const task: RegexTask = {
    pattern: pattern.value,
    flags: flags.value,
    text: text.value,
    replacement: replaceEnabled.value ? replacement.value : null,
  }

  processing.value = true
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    regexWorker.cancel()
  }, REGEX_TIMEOUT_MS)

  try {
    const response = await regexWorker.run(task)
    if (request !== requestCounter) return
    result.value = response
    resultText.value = task.text
  } catch (err: unknown) {
    if (request !== requestCounter) return
    let message = err instanceof Error ? err.message : 'Gagal menjalankan regex.'
    if (timedOut) {
      message = `Pencarian dihentikan karena lebih dari ${REGEX_TIMEOUT_MS / 1000} detik. Pola ini kemungkinan terlalu berat (catastrophic backtracking).`
    } else if (isAbortError(err)) {
      return
    }
    result.value = { ok: false, error: message }
  } finally {
    clearTimeout(timer)
    if (request === requestCounter) processing.value = false
  }
}

const scheduleExecute = debounce(() => void execute(), RUN_DELAY_MS)

watch([pattern, flags, text, replaceEnabled, replacement], () => {
  scheduleExecute()
})

function toggleFlag(flag: RegexFlag): void {
  if (selectedFlags.has(flag)) selectedFlags.delete(flag)
  else selectedFlags.add(flag)
}

function loadSample(): void {
  pattern.value = SAMPLE_PATTERN
  text.value = SAMPLE_TEXT
  replacement.value = SAMPLE_REPLACEMENT
  replaceEnabled.value = true
  selectedFlags.clear()
  selectedFlags.add('g')
}

const successResult = computed(() => (result.value?.ok ? result.value : null))
const errorMessage = computed(() => (result.value && !result.value.ok ? result.value.error : ''))

const segments = computed(() =>
  successResult.value ? buildHighlightSegments(resultText.value, successResult.value.matches) : [],
)

const summary = computed(() => {
  if (!successResult.value) return ''
  const { total, matches } = successResult.value
  if (total === 0) return 'Tidak ada kecocokan.'
  const base = `${total.toLocaleString('id-ID')} kecocokan`
  return total > matches.length
    ? `${base}, hanya ${MAX_REPORTED_MATCHES.toLocaleString('id-ID')} pertama yang ditampilkan.`
    : `${base}.`
})

onBeforeUnmount(() => {
  scheduleExecute.cancel()
  requestCounter += 1
  regexWorker.dispose()
})
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between gap-2">
          <label :for="patternInputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
            Pola regex
          </label>
          <button
            type="button"
            class="rounded-md px-2.5 py-1.5 text-xs font-medium text-accent-600 hover:bg-accent-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400 dark:hover:bg-accent-950/50"
            @click="loadSample"
          >
            Isi contoh
          </button>
        </div>
        <div
          :class="[
            'flex items-center rounded-md border bg-white font-mono text-sm transition focus-within:ring-3 dark:bg-stone-950',
            errorMessage
              ? 'border-rose-500 focus-within:ring-rose-500/15'
              : 'border-stone-300 focus-within:border-accent-600 focus-within:ring-accent-500/15 dark:border-stone-700 dark:focus-within:border-accent-400',
          ]"
        >
          <span class="pl-3.5 text-stone-400 select-none" aria-hidden="true">/</span>
          <input
            :id="patternInputId"
            v-model="pattern"
            type="text"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder="contoh: \d{4}-\d{2}-\d{2}"
            :aria-invalid="Boolean(errorMessage)"
            class="min-w-0 flex-1 bg-transparent px-1.5 py-2.5 text-stone-900 placeholder:text-stone-400 focus:outline-none dark:text-stone-100 dark:placeholder:text-stone-500"
          />
          <span class="pr-3.5 text-stone-400 select-none" aria-hidden="true">/{{ flags }}</span>
        </div>
      </div>

      <fieldset class="flex flex-col gap-2">
        <legend class="mb-2 font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Flag
        </legend>
        <div class="flex flex-wrap gap-2">
          <label v-for="item in REGEX_FLAGS" :key="item.flag" class="cursor-pointer" :title="item.description">
            <input
              type="checkbox"
              :checked="selectedFlags.has(item.flag)"
              class="peer sr-only"
              @change="toggleFlag(item.flag)"
            />
            <span
              class="flex h-9 items-center gap-1.5 rounded-md border border-stone-300 px-3 text-sm text-stone-700 transition-colors peer-checked:border-accent-600 peer-checked:bg-accent-50 peer-checked:text-accent-800 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-500 hover:border-stone-900 dark:border-stone-700 dark:text-stone-200 dark:peer-checked:border-accent-400 dark:peer-checked:bg-accent-950/50 dark:peer-checked:text-accent-200 dark:hover:border-stone-400"
            >
              <span class="font-mono font-semibold">{{ item.flag }}</span>
              <span class="text-xs text-stone-500 dark:text-stone-400">{{ item.name }}</span>
              <span class="sr-only">: {{ item.description }}</span>
            </span>
          </label>
        </div>
      </fieldset>

      <div
        v-if="errorMessage"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ errorMessage }}
      </div>

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <CodeArea
          v-model="text"
          label="Teks uji"
          placeholder="Tempel teks yang ingin dicocokkan dengan pola..."
          :rows="12"
          :show-copy="false"
        />

        <div class="flex flex-col gap-2">
          <div class="flex min-h-7 flex-wrap items-center justify-between gap-2">
            <h2 class="text-sm font-semibold text-stone-800 dark:text-stone-200">Hasil highlight</h2>
            <span role="status" aria-live="polite" class="font-mono text-xs text-stone-500 dark:text-stone-400">
              {{ processing ? 'Mencocokkan...' : summary }}
            </span>
          </div>
          <div
            class="min-h-74 flex-1 overflow-auto rounded-md border border-stone-300 bg-stone-50 p-3.5 font-mono text-[13px] leading-relaxed wrap-break-word whitespace-pre-wrap text-stone-800 dark:border-stone-700 dark:bg-stone-950/50 dark:text-stone-200"
          >
            <template v-if="successResult && resultText">
              <template v-for="(segment, index) in segments" :key="index">
                <mark
                  v-if="segment.matchNumber !== null"
                  :class="['rounded-sm', MARK_CLASS[segment.matchNumber % 2]]"
                  :title="`Kecocokan #${segment.matchNumber}`"
                >{{ segment.text }}</mark>
                <template v-else>{{ segment.text }}</template>
              </template>
            </template>
            <span v-else class="font-sans text-stone-400 dark:text-stone-500">Kecocokan akan ditandai di sini.</span>
          </div>
        </div>
      </div>

      <section v-if="successResult && successResult.matches.length > 0" class="flex flex-col gap-2">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Daftar kecocokan
        </h2>
        <div class="max-h-96 overflow-auto">
          <table class="w-full min-w-lg text-left text-sm">
            <thead class="sticky top-0 bg-white dark:bg-stone-900">
              <tr class="border-b border-stone-300/80 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
                <th scope="col" class="py-2 pr-4 font-medium">#</th>
                <th scope="col" class="py-2 pr-4 font-medium">Posisi</th>
                <th scope="col" class="py-2 pr-4 font-medium">Kecocokan</th>
                <th scope="col" class="py-2 font-medium">Grup</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-300/80 dark:divide-stone-800">
              <tr v-for="(match, index) in successResult.matches" :key="index" class="align-top">
                <td class="py-2 pr-4 font-mono text-stone-500 tabular-nums dark:text-stone-400">{{ index + 1 }}</td>
                <td class="py-2 pr-4 font-mono whitespace-nowrap text-stone-600 tabular-nums dark:text-stone-400">
                  {{ match.index }}–{{ match.end }}
                </td>
                <td class="py-2 pr-4 font-mono break-all text-stone-900 dark:text-stone-100">
                  {{ match.value || '(kosong)' }}
                </td>
                <td class="py-2">
                  <span v-if="match.groups.length === 0" class="text-stone-400 dark:text-stone-500">—</span>
                  <ul v-else class="flex flex-col gap-0.5 font-mono text-xs">
                    <li v-for="group in match.groups" :key="group.name" class="break-all">
                      <span class="text-accent-700 dark:text-accent-400">{{ group.name }}</span>
                      <span class="text-stone-400"> = </span>
                      <span v-if="group.value === null" class="text-stone-400 italic dark:text-stone-500">tidak cocok</span>
                      <span v-else class="text-stone-800 dark:text-stone-200">{{ group.value }}</span>
                    </li>
                  </ul>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="flex flex-col gap-3 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <label class="flex items-center gap-2 text-sm font-medium text-stone-800 dark:text-stone-200">
          <input
            v-model="replaceEnabled"
            type="checkbox"
            class="h-4 w-4 rounded border-stone-300 text-accent-600 focus:ring-accent-500"
          />
          <span>Ganti teks (replace)</span>
        </label>

        <template v-if="replaceEnabled">
          <div class="flex flex-col gap-2">
            <label :for="replacementInputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
              Teks pengganti
            </label>
            <input
              :id="replacementInputId"
              v-model="replacement"
              type="text"
              autocomplete="off"
              spellcheck="false"
              placeholder="Boleh pakai $1, $&, atau $<nama>"
              class="rounded-md border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-accent-400"
            />
          </div>
          <CodeArea
            :model-value="successResult?.replaced ?? ''"
            label="Hasil penggantian"
            placeholder="Hasil penggantian akan muncul di sini..."
            :rows="8"
            readonly
          />
        </template>
      </section>

      <details class="group rounded-lg border border-stone-300/80 dark:border-stone-800">
        <summary
          class="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-stone-200"
        >
          Referensi singkat sintaks
          <i class="bi bi-chevron-down leading-none transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <dl class="grid grid-cols-1 gap-x-6 border-t border-stone-300/80 px-4 py-3 sm:grid-cols-2 dark:border-stone-800">
          <div v-for="item in CHEATSHEET" :key="item.token" class="flex items-baseline gap-3 py-1.5">
            <dt class="w-32 shrink-0 font-mono text-xs text-accent-700 dark:text-accent-400">{{ item.token }}</dt>
            <dd class="text-sm text-stone-600 dark:text-stone-400">{{ item.meaning }}</dd>
          </div>
        </dl>
      </details>
    </div>
  </ToolLayout>
</template>
