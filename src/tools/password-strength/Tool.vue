<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import { MAX_PASSWORD_LENGTH, analyzePassword, type CharacterClasses } from '@/lib/passwordStrength'
import meta from './meta'

const CLASS_LABELS: readonly { key: keyof CharacterClasses; label: string }[] = [
  { key: 'lowercase', label: 'Lowercase' },
  { key: 'uppercase', label: 'Uppercase' },
  { key: 'numbers', label: 'Numbers' },
  { key: 'symbols', label: 'Symbols' },
]

const inputId = useId()
const hintId = useId()

const password = ref('')
const visible = ref(false)

const analysis = computed(() => analyzePassword(password.value))

const strengthBarColor = computed(() => {
  switch (analysis.value?.strength.score) {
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
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div class="flex flex-col gap-1.5">
        <label :for="inputId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">Password</label>
        <div class="flex gap-2">
          <input
            :id="inputId"
            v-model="password"
            :type="visible ? 'text' : 'password'"
            :maxlength="MAX_PASSWORD_LENGTH"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            placeholder="Type a password to check"
            :aria-describedby="hintId"
            class="h-11 min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-3.5 font-mono text-base text-stone-900 placeholder:font-sans placeholder:text-stone-400 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:focus:border-accent-400"
          />
          <button
            type="button"
            :aria-pressed="visible"
            :aria-label="visible ? 'Hide password' : 'Show password'"
            class="inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-stone-300 bg-white text-stone-700 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-400"
            @click="visible = !visible"
          >
            <i :class="['bi leading-none', visible ? 'bi-eye-slash' : 'bi-eye']" aria-hidden="true" />
          </button>
        </div>
        <p :id="hintId" class="text-xs text-stone-500 dark:text-stone-400">
          Checked right on your device. Nothing is stored or sent anywhere.
        </p>
      </div>

      <template v-if="analysis">
        <div
          class="flex flex-col gap-3 rounded-md border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950/60"
          aria-live="polite"
        >
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <span class="text-lg font-semibold text-stone-900 dark:text-white">
              Kekuatan: {{ analysis.strength.label }}
            </span>
            <span class="font-mono text-xs text-stone-500 tabular-nums dark:text-stone-400">
              ~{{ analysis.strength.entropyBits }} bits of entropy · {{ analysis.length }} {{ analysis.length === 1 ? 'character' : 'characters' }}
            </span>
          </div>
          <div class="grid grid-cols-4 gap-1.5" aria-hidden="true">
            <div
              v-for="segment in 4"
              :key="segment"
              :class="[
                'h-1.5 rounded-full transition-colors',
                segment <= analysis.strength.score ? strengthBarColor : 'bg-stone-200 dark:bg-stone-800',
              ]"
            />
          </div>
          <ul class="flex flex-wrap gap-x-5 gap-y-1.5 pt-1" aria-label="Character types">
            <li
              v-for="item in CLASS_LABELS"
              :key="item.key"
              :class="[
                'flex items-center gap-1.5 text-sm',
                analysis.classes[item.key] ? 'text-emerald-700 dark:text-emerald-400' : 'text-stone-500 dark:text-stone-400',
              ]"
            >
              <i :class="['bi leading-none', analysis.classes[item.key] ? 'bi-check-circle-fill' : 'bi-circle']" aria-hidden="true" />
              <span>{{ item.label }}</span>
              <span class="sr-only">{{ analysis.classes[item.key] ? '(present)' : '(missing)' }}</span>
            </li>
          </ul>
        </div>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section class="flex flex-col gap-2">
            <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Findings
            </h2>
            <p v-if="analysis.warnings.length === 0" class="flex items-start gap-2 text-sm text-emerald-700 dark:text-emerald-400">
              <i class="bi bi-check2-circle mt-0.5 leading-none" aria-hidden="true" />
              <span>No common weak patterns found.</span>
            </p>
            <ul v-else class="flex flex-col gap-2">
              <li
                v-for="warning in analysis.warnings"
                :key="warning"
                class="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-300"
              >
                <i class="bi bi-exclamation-triangle mt-0.5 leading-none" aria-hidden="true" />
                <span>{{ warning }}</span>
              </li>
            </ul>

            <h2 class="mt-3 font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Suggestions
            </h2>
            <ul class="flex flex-col gap-2">
              <li
                v-for="suggestion in analysis.suggestions"
                :key="suggestion"
                class="flex items-start gap-2 text-sm text-stone-700 dark:text-stone-300"
              >
                <i class="bi bi-lightbulb mt-0.5 leading-none text-accent-600 dark:text-accent-400" aria-hidden="true" />
                <span>{{ suggestion }}</span>
              </li>
            </ul>
          </section>

          <section class="flex flex-col gap-2">
            <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
              Estimated time to crack
            </h2>
            <dl class="divide-y divide-stone-300/80 dark:divide-stone-800">
              <div v-for="item in analysis.crackTimes" :key="item.scenario" class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
                <dt class="text-sm text-stone-700 dark:text-stone-300">{{ item.scenario }}</dt>
                <dd class="font-mono text-sm font-medium text-stone-900 tabular-nums dark:text-stone-100">{{ item.duration }}</dd>
              </div>
            </dl>
            <p class="text-xs text-stone-500 dark:text-stone-400">
              A rough estimate based on the average number of guesses. Real attackers can be faster if the password
              has ever leaked from another site.
            </p>
          </section>
        </div>
      </template>
    </div>
  </ToolLayout>
</template>
