<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  checkContrast,
  contrastRatio,
  formatColor,
  parseColor,
  toHex,
  type ColorFormats,
  type ParsedColor,
} from '@/lib/color'
import meta from './meta'

type ColorState = { ok: true; parsed: ParsedColor; formats: ColorFormats } | { ok: false; error: string }

const FORMAT_LABELS: readonly { key: keyof ColorFormats; label: string }[] = [
  { key: 'hex', label: 'HEX' },
  { key: 'rgb', label: 'RGB' },
  { key: 'hsl', label: 'HSL' },
  { key: 'oklch', label: 'OKLCH' },
]

const colorInputId = useId()
const colorPickerId = useId()
const colorErrorId = useId()
const backgroundInputId = useId()
const backgroundPickerId = useId()
const backgroundErrorId = useId()

const colorInput = ref('#e8590c')
const backgroundInput = ref('#ffffff')

function resolveColor(input: string): ColorState {
  try {
    const parsed = parseColor(input)
    return { ok: true, parsed, formats: formatColor(parsed.color) }
  } catch (err: unknown) {
    return { ok: false, error: err instanceof Error ? err.message : 'Warna tidak valid.' }
  }
}

const foreground = computed(() => resolveColor(colorInput.value))
const background = computed(() => resolveColor(backgroundInput.value))

const pickerValue = computed(() =>
  foreground.value.ok ? toHex(foreground.value.parsed.color, false) : '#000000',
)
const backgroundPickerValue = computed(() =>
  background.value.ok ? toHex(background.value.parsed.color, false) : '#ffffff',
)

const contrast = computed(() => {
  if (!foreground.value.ok || !background.value.ok) return null
  const ratio = contrastRatio(foreground.value.parsed.color, background.value.parsed.color)
  return {
    ratioText: `${(Math.floor(ratio * 100) / 100).toLocaleString('id-ID', { minimumFractionDigits: 2 })} : 1`,
    checks: checkContrast(ratio),
    style: { color: foreground.value.formats.rgb, backgroundColor: background.value.formats.rgb },
  }
})

function onPickerInput(event: Event): void {
  colorInput.value = (event.target as HTMLInputElement).value
}

function onBackgroundPickerInput(event: Event): void {
  backgroundInput.value = (event.target as HTMLInputElement).value
}

function swapColors(): void {
  const previous = colorInput.value
  colorInput.value = backgroundInput.value
  backgroundInput.value = previous
}

const textInputClass = (invalid: boolean): string[] => [
  'h-10 min-w-0 flex-1 rounded-md border bg-white px-3 font-mono text-sm text-stone-900 placeholder:text-stone-400 focus:ring-3 focus:outline-none dark:bg-stone-950 dark:text-stone-100',
  invalid
    ? 'border-rose-500 focus:border-rose-600 focus:ring-rose-500/15'
    : 'border-stone-300 focus:border-accent-600 focus:ring-accent-500/15 dark:border-stone-700 dark:focus:border-accent-400',
]

const pickerClass =
  'h-10 w-12 shrink-0 cursor-pointer rounded-md border border-stone-300 bg-white p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-950'
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-8">
      <section class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="flex flex-col gap-3">
          <label :for="colorInputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
            Kode warna
          </label>
          <div class="flex items-center gap-2">
            <input
              :id="colorPickerId"
              type="color"
              :value="pickerValue"
              aria-label="Pilih warna"
              :class="pickerClass"
              @input="onPickerInput"
            />
            <input
              :id="colorInputId"
              v-model="colorInput"
              type="text"
              spellcheck="false"
              autocomplete="off"
              placeholder="#e8590c, rgb(232 89 12), hsl(...), oklch(...)"
              :aria-invalid="!foreground.ok"
              :aria-describedby="!foreground.ok ? colorErrorId : undefined"
              :class="textInputClass(!foreground.ok)"
            />
          </div>
          <p v-if="!foreground.ok" :id="colorErrorId" role="alert" class="text-xs text-rose-700 dark:text-rose-400">
            {{ foreground.error }}
          </p>
          <p v-else class="text-xs text-stone-500 dark:text-stone-400">
            Mendukung HEX (3, 4, 6, 8 digit), rgb(), hsl(), dan oklch(), termasuk alpha.
          </p>

          <div
            class="h-32 rounded-lg border border-stone-300/80 dark:border-stone-800"
            :style="{ backgroundColor: foreground.ok ? foreground.formats.rgb : 'transparent' }"
            aria-hidden="true"
          />
        </div>

        <div class="flex flex-col gap-2">
          <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Hasil konversi
          </h2>
          <dl v-if="foreground.ok" class="divide-y divide-stone-300/80 dark:divide-stone-800">
            <div v-for="item in FORMAT_LABELS" :key="item.key" class="flex items-center gap-3 py-2.5">
              <dt class="w-16 shrink-0 font-mono text-xs text-stone-500 dark:text-stone-400">{{ item.label }}</dt>
              <dd class="min-w-0 flex-1 truncate font-mono text-sm text-stone-900 dark:text-stone-100">
                {{ foreground.formats[item.key] }}
              </dd>
              <CopyButton :text="foreground.formats[item.key]" />
            </div>
          </dl>
          <p v-else class="py-2 text-sm text-stone-500 dark:text-stone-400">
            Masukkan warna yang valid untuk melihat hasilnya.
          </p>
          <p
            v-if="foreground.ok && foreground.parsed.outOfGamut"
            class="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
          >
            Warna OKLCH ini berada di luar jangkauan sRGB, jadi nilai HEX, RGB, dan HSL adalah versi terdekatnya.
          </p>
        </div>
      </section>

      <section class="flex flex-col gap-4 border-t border-stone-300/80 pt-6 dark:border-stone-800">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Cek kontras WCAG
        </h2>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div class="flex flex-col gap-3">
            <label :for="backgroundInputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
              Warna latar
            </label>
            <div class="flex items-center gap-2">
              <input
                :id="backgroundPickerId"
                type="color"
                :value="backgroundPickerValue"
                aria-label="Pilih warna latar"
                :class="pickerClass"
                @input="onBackgroundPickerInput"
              />
              <input
                :id="backgroundInputId"
                v-model="backgroundInput"
                type="text"
                spellcheck="false"
                autocomplete="off"
                placeholder="#ffffff"
                :aria-invalid="!background.ok"
                :aria-describedby="!background.ok ? backgroundErrorId : undefined"
                :class="textInputClass(!background.ok)"
              />
              <button
                type="button"
                class="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border border-stone-300 px-3 text-sm font-medium text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:text-stone-200 dark:hover:border-stone-400"
                @click="swapColors"
              >
                <i class="bi bi-arrow-left-right leading-none" aria-hidden="true" />
                <span>Tukar</span>
              </button>
            </div>
            <p v-if="!background.ok" :id="backgroundErrorId" role="alert" class="text-xs text-rose-700 dark:text-rose-400">
              {{ background.error }}
            </p>
            <p v-else class="text-xs text-stone-500 dark:text-stone-400">
              Warna utama dipakai sebagai warna teks di atas warna latar ini.
            </p>

            <div
              v-if="contrast"
              class="flex flex-col gap-1 rounded-lg border border-stone-300/80 p-5 dark:border-stone-800"
              :style="contrast.style"
            >
              <p class="font-display text-2xl font-bold">Teks besar 24px</p>
              <p class="text-[15px]">Contoh teks normal untuk melihat keterbacaan warna.</p>
            </div>
          </div>

          <div v-if="contrast" class="flex flex-col gap-3">
            <div>
              <p class="text-sm text-stone-600 dark:text-stone-400">Rasio kontras</p>
              <p class="font-mono text-3xl font-medium tabular-nums text-stone-950 dark:text-white" aria-live="polite">
                {{ contrast.ratioText }}
              </p>
            </div>
            <ul class="divide-y divide-stone-300/80 dark:divide-stone-800">
              <li v-for="check in contrast.checks" :key="check.label" class="flex items-center justify-between gap-3 py-2">
                <span class="text-sm text-stone-700 dark:text-stone-300">
                  {{ check.label }}
                  <span class="font-mono text-xs text-stone-500 dark:text-stone-400">(min. {{ check.minimum }}:1)</span>
                </span>
                <span
                  :class="[
                    'inline-flex items-center gap-1 font-mono text-xs font-medium',
                    check.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400',
                  ]"
                >
                  <i :class="['bi leading-none', check.passed ? 'bi-check-circle-fill' : 'bi-x-circle-fill']" aria-hidden="true" />
                  {{ check.passed ? 'Lolos' : 'Gagal' }}
                </span>
              </li>
            </ul>
            <p class="text-xs text-stone-500 dark:text-stone-400">
              Teks besar berarti minimal 24px, atau 18,66px jika tebal. Alpha pada warna latar diabaikan.
            </p>
          </div>
        </div>
      </section>
    </div>
  </ToolLayout>
</template>
