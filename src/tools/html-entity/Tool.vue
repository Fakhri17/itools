<script setup lang="ts">
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CodeArea from '@/components/ui/CodeArea.vue'
import { debounce } from '@/lib/debounce'
import {
  createDomEntityResolver,
  decodeHtmlEntities,
  encodeHtmlEntities,
  type NumericEntityFormat,
} from '@/lib/htmlEntity'
import meta from './meta'

type Mode = 'encode' | 'decode'

const LARGE_INPUT_CHARS = 50_000
const LARGE_INPUT_DELAY_MS = 200

const MODES: readonly { value: Mode; label: string }[] = [
  { value: 'encode', label: 'Encode' },
  { value: 'decode', label: 'Decode' },
]

const FORMATS: readonly { value: NumericEntityFormat; label: string }[] = [
  { value: 'decimal', label: 'Decimal (&#233;)' },
  { value: 'hex', label: 'Hexadecimal (&#xE9;)' },
]

const PLACEHOLDERS: Record<Mode, string> = {
  encode: 'Example: <p>Price < $10 & free shipping</p>',
  decode: 'Example: &lt;p&gt;Caf&eacute; &amp; Bar&lt;/p&gt;',
}

const nonAsciiId = useId()

const mode = ref<Mode>('encode')
const encodeNonAscii = ref(false)
const numericFormat = ref<NumericEntityFormat>('decimal')
const input = ref('')
const output = ref('')

const resolveNamed = createDomEntityResolver()

function process(): void {
  if (!input.value) {
    output.value = ''
    return
  }
  output.value =
    mode.value === 'encode'
      ? encodeHtmlEntities(input.value, { encodeNonAscii: encodeNonAscii.value, numericFormat: numericFormat.value })
      : decodeHtmlEntities(input.value, resolveNamed)
}

const scheduleProcess = debounce(process, LARGE_INPUT_DELAY_MS)

watch([input, mode, encodeNonAscii, numericFormat], () => {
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

function swap(): void {
  scheduleProcess.cancel()
  process()
  const previousOutput = output.value
  mode.value = mode.value === 'encode' ? 'decode' : 'encode'
  input.value = previousOutput
}
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-center gap-2">
        <div
          role="tablist"
          aria-label="HTML entity mode"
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
          Swap Input & Output
        </button>
      </div>

      <div v-if="mode === 'encode'" class="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div class="flex items-center gap-2">
          <input :id="nonAsciiId" v-model="encodeNonAscii" type="checkbox" class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500" />
          <label :for="nonAsciiId" class="text-sm text-stone-700 dark:text-stone-200">Also encode non-ASCII characters (é, ©, emoji)</label>
        </div>
        <fieldset v-if="encodeNonAscii" class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-700 dark:text-stone-300">
          <legend class="sr-only">Numeric entity format</legend>
          <label v-for="item in FORMATS" :key="item.value" class="flex items-center gap-2">
            <input v-model="numericFormat" type="radio" name="html-entity-format" :value="item.value" class="h-4 w-4" />
            <span class="font-mono text-xs">{{ item.label }}</span>
          </label>
        </fieldset>
      </div>

      <p class="text-xs text-stone-500 dark:text-stone-400">
        <template v-if="mode === 'encode'">
          The characters <code class="font-mono">&amp; &lt; &gt; " '</code> are always encoded so the text is safe to display inside HTML.
        </template>
        <template v-else>
          Supports named entities (<code class="font-mono">&amp;copy;</code>) and numeric ones
          (<code class="font-mono">&amp;#169;</code>, <code class="font-mono">&amp;#xA9;</code>).
        </template>
      </p>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CodeArea
          v-model="input"
          :label="mode === 'encode' ? 'Plain text' : 'Text with entities'"
          :placeholder="PLACEHOLDERS[mode]"
          :rows="10"
          allow-upload
          upload-accept=".html,.htm,.xml,.txt,text/html,text/plain"
        />
        <CodeArea
          v-model="output"
          :label="mode === 'encode' ? 'Encoded output' : 'Decoded output'"
          placeholder="The converted result will appear here automatically..."
          :rows="10"
          readonly
          :download-filename="mode === 'encode' ? 'encoded.html' : 'decoded.html'"
          download-mime="text/html;charset=utf-8"
        />
      </div>
    </div>
  </ToolLayout>
</template>
