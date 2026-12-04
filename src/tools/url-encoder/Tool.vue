<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import { debounce } from '@/lib/debounce'
import { decodeUrl, encodeUrl, parseUrl, type ParsedUrl, type UrlCodecScope } from '@/lib/url'
import meta from './meta'

type Mode = 'encode' | 'decode' | 'parse'

const LARGE_INPUT_CHARS = 50_000
const LARGE_INPUT_DELAY_MS = 200

const MODES: readonly { value: Mode; label: string }[] = [
  { value: 'encode', label: 'Encode' },
  { value: 'decode', label: 'Decode' },
  { value: 'parse', label: 'Parse URL' },
]

const SAMPLE_URL = 'https://example.com/search/latest%20results?q=iced+coffee&city=Bandung&page=2#reviews'

const urlInputId = useId()

const mode = ref<Mode>('encode')
const scope = ref<UrlCodecScope>('component')
const formEncoding = ref(false)
const input = ref('')
const output = ref('')
const error = ref('')
const urlInput = ref('')

function process(): void {
  error.value = ''
  if (!input.value || mode.value === 'parse') {
    output.value = ''
    return
  }

  const options = { scope: scope.value, formEncoding: formEncoding.value }
  try {
    output.value = mode.value === 'encode' ? encodeUrl(input.value, options) : decodeUrl(input.value, options)
  } catch (err: unknown) {
    output.value = ''
    error.value = err instanceof Error ? err.message : 'Failed to process input.'
  }
}

const scheduleProcess = debounce(process, LARGE_INPUT_DELAY_MS)

watch([input, mode, scope, formEncoding], () => {
  if (input.value.length > LARGE_INPUT_CHARS) {
    scheduleProcess()
  } else {
    scheduleProcess.cancel()
    process()
  }
})

function swap(): void {
  scheduleProcess.cancel()
  process()
  const previousOutput = output.value
  mode.value = mode.value === 'encode' ? 'decode' : 'encode'
  input.value = previousOutput
}

const parseResult = computed<{ ok: true; value: ParsedUrl } | { ok: false; error: string } | null>(() => {
  if (!urlInput.value.trim()) return null
  try {
    return { ok: true, value: parseUrl(urlInput.value) }
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid URL.' }
  }
})

const urlParts = computed(() => {
  if (!parseResult.value?.ok) return []
  const url = parseResult.value.value
  return [
    { label: 'Protocol', value: url.protocol },
    { label: 'Username', value: url.username },
    { label: 'Password', value: url.password },
    { label: 'Host', value: url.hostname },
    { label: 'Port', value: url.port },
    { label: 'Origin', value: url.origin },
    { label: 'Path', value: url.pathname },
    { label: 'Query', value: url.search },
    { label: 'Fragment', value: url.hash },
  ].filter((part) => part.value && part.value !== 'null')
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
          aria-label="URL mode"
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
          v-if="mode !== 'parse'"
          type="button"
          :disabled="!output"
          class="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          @click="swap"
        >
          Swap Input & Output
        </button>
      </div>

      <template v-if="mode !== 'parse'">
        <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
          <fieldset class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-700 dark:text-stone-300">
            <legend class="sr-only">Encoding scope</legend>
            <label class="flex items-center gap-2">
              <input
                v-model="scope"
                type="radio"
                name="url-scope"
                value="component"
                class="h-4 w-4 border-stone-300 text-accent-600 focus:ring-accent-500"
              />
              <span>Component / parameter value</span>
            </label>
            <label class="flex items-center gap-2">
              <input
                v-model="scope"
                type="radio"
                name="url-scope"
                value="full"
                class="h-4 w-4 border-stone-300 text-accent-600 focus:ring-accent-500"
              />
              <span>Full URL</span>
            </label>
          </fieldset>

          <label
            v-if="scope === 'component'"
            class="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300"
          >
            <input
              v-model="formEncoding"
              type="checkbox"
              class="h-4 w-4 rounded border-stone-300 text-accent-600 focus:ring-accent-500"
            />
            <span>{{ mode === 'encode' ? 'Spaces as +' : 'Treat + as space' }}</span>
          </label>
        </div>

        <p class="text-xs text-stone-500 dark:text-stone-400">
          <template v-if="scope === 'component'">
            All special characters (including <code class="font-mono">/ ? & = #</code>) are encoded. Use this for query string
            values or path segments.
          </template>
          <template v-else>
            URL structure characters (<code class="font-mono">: / ? & = #</code>) are left as is. Use this for a full URL
            that contains spaces or non-ASCII letters.
          </template>
        </p>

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
            :label="mode === 'encode' ? 'Plain text' : 'Encoded text'"
            :placeholder="
              mode === 'encode'
                ? 'Type or paste text, for example: coffee & toast'
                : 'Paste encoded text, for example: coffee%20%26%20toast'
            "
            :rows="10"
            :error="Boolean(error)"
          />
          <CodeArea
            v-model="output"
            :label="mode === 'encode' ? 'Encoded output' : 'Decoded output'"
            placeholder="The converted result will appear here automatically..."
            :rows="10"
            readonly
          />
        </div>
      </template>

      <template v-else>
        <div class="flex flex-col gap-2">
          <div class="flex items-center justify-between gap-2">
            <label :for="urlInputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">URL</label>
            <button
              type="button"
              class="rounded-md px-2.5 py-1.5 text-xs font-medium text-accent-600 hover:bg-accent-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:text-accent-400 dark:hover:bg-accent-950/50"
              @click="urlInput = SAMPLE_URL"
            >
              Load sample
            </button>
          </div>
          <input
            :id="urlInputId"
            v-model="urlInput"
            type="url"
            autocomplete="off"
            spellcheck="false"
            placeholder="https://example.com/page?q=search+terms"
            :aria-invalid="parseResult?.ok === false"
            class="rounded-md border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-accent-400"
          />
        </div>

        <div
          v-if="parseResult && !parseResult.ok"
          role="alert"
          class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
        >
          {{ parseResult.error }}
        </div>

        <div v-else-if="parseResult" class="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section class="flex flex-col gap-2">
            <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              URL parts
            </h2>
            <dl class="divide-y divide-stone-300/80 dark:divide-stone-800">
              <div
                v-for="part in urlParts"
                :key="part.label"
                class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-2.5"
              >
                <dt class="text-sm text-stone-600 dark:text-stone-400">{{ part.label }}</dt>
                <dd class="flex min-w-0 items-center gap-2">
                  <span class="font-mono text-sm break-all text-stone-900 dark:text-stone-100">{{ part.value }}</span>
                  <CopyButton :text="part.value" class="shrink-0" />
                </dd>
              </div>
            </dl>
          </section>

          <section class="flex flex-col gap-2">
            <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Query parameters ({{ parseResult.value.params.length }})
            </h2>
            <p v-if="parseResult.value.params.length === 0" class="py-2.5 text-sm text-stone-500 dark:text-stone-400">
              This URL has no query parameters.
            </p>
            <div v-else class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead>
                  <tr class="border-b border-stone-300/80 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
                    <th scope="col" class="py-2 pr-4 font-medium">Name</th>
                    <th scope="col" class="py-2 pr-4 font-medium">Value (decoded)</th>
                    <th scope="col" class="py-2 font-medium"><span class="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-stone-300/80 dark:divide-stone-800">
                  <tr v-for="(param, index) in parseResult.value.params" :key="`${index}-${param.key}`">
                    <th scope="row" class="py-2.5 pr-4 font-mono font-medium break-all text-stone-900 dark:text-stone-100">
                      {{ param.key }}
                    </th>
                    <td class="py-2.5 pr-4 font-mono break-all text-stone-800 dark:text-stone-200">
                      {{ param.value || '(empty)' }}
                    </td>
                    <td class="py-2.5 text-right">
                      <CopyButton :text="param.value" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </template>
    </div>
  </ToolLayout>
</template>
