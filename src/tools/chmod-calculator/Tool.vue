<script setup lang="ts">
import { computed, reactive, ref, useId } from 'vue'
import ToolLayout from '@/components/layout/ToolLayout.vue'
import CopyButton from '@/components/ui/CopyButton.vue'
import {
  CHMOD_PRESETS,
  parseOctalMode,
  parseSymbolicMode,
  stateToOctal,
  stateToSymbolic,
  type ChmodState,
} from '@/lib/chmod'
import meta from './meta'

const octalId = useId()
const symbolicId = useId()
const pathId = useId()
const recursiveId = useId()

const state = reactive<ChmodState>(parseOctalMode('755'))
const octalDraft = ref('755')
const symbolicDraft = ref('rwxr-xr-x')
const inputError = ref('')
const targetPath = ref('script.sh')
const recursive = ref(false)

const octal = computed(() => stateToOctal(state))
const symbolic = computed(() => stateToSymbolic(state))

const command = computed(() => {
  const flag = recursive.value ? '-R ' : ''
  const path = targetPath.value.trim() || 'file'
  return `chmod ${flag}${octal.value.short} ${path}`
})

function syncDraftsFromState(): void {
  octalDraft.value = stateToOctal(state).short
  symbolicDraft.value = stateToSymbolic(state)
  inputError.value = ''
}

function applyState(next: ChmodState): void {
  state.owner = { ...next.owner }
  state.group = { ...next.group }
  state.other = { ...next.other }
  state.setuid = next.setuid
  state.setgid = next.setgid
  state.sticky = next.sticky
}

function handleOctalInput(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  octalDraft.value = value
  try {
    applyState(parseOctalMode(value))
    symbolicDraft.value = stateToSymbolic(state)
    inputError.value = ''
  } catch (err: unknown) {
    inputError.value = err instanceof Error ? err.message : 'Invalid octal mode.'
  }
}

function handleSymbolicInput(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  symbolicDraft.value = value
  try {
    applyState(parseSymbolicMode(value))
    octalDraft.value = stateToOctal(state).short
    inputError.value = ''
  } catch (err: unknown) {
    inputError.value = err instanceof Error ? err.message : 'Invalid symbolic mode.'
  }
}

function selectPreset(octalValue: string): void {
  applyState(parseOctalMode(octalValue))
  syncDraftsFromState()
}

const ROLES: readonly { key: 'owner' | 'group' | 'other'; label: string }[] = [
  { key: 'owner', label: 'Owner' },
  { key: 'group', label: 'Group' },
  { key: 'other', label: 'Public' },
]
</script>

<template>
  <ToolLayout :meta="meta">
    <div class="flex flex-col gap-6">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <div class="flex items-center justify-between gap-2">
            <label :for="octalId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
              Octal
            </label>
            <CopyButton :text="octal.short" />
          </div>
          <input
            :id="octalId"
            :value="octalDraft"
            type="text"
            maxlength="4"
            spellcheck="false"
            class="rounded-md border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-lg font-semibold text-stone-950 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-white dark:focus:border-accent-400"
            @input="handleOctalInput"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <div class="flex items-center justify-between gap-2">
            <label :for="symbolicId" class="text-sm font-semibold text-stone-800 dark:text-stone-200">
              Symbolic
            </label>
            <CopyButton :text="symbolic" />
          </div>
          <input
            :id="symbolicId"
            :value="symbolicDraft"
            type="text"
            maxlength="10"
            spellcheck="false"
            class="rounded-md border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-lg font-semibold text-stone-950 focus:border-accent-600 focus:ring-3 focus:ring-accent-500/15 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-white dark:focus:border-accent-400"
            @input="handleSymbolicInput"
          />
        </div>
      </div>

      <div
        v-if="inputError"
        role="alert"
        class="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
      >
        {{ inputError }}
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <fieldset
          v-for="role in ROLES"
          :key="role.key"
          class="flex flex-col gap-2.5 rounded-md border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950/60"
        >
          <legend class="px-1 font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            {{ role.label }}
          </legend>
          <label class="flex items-center justify-between gap-2 text-sm text-stone-800 dark:text-stone-200">
            <span class="flex items-center gap-2">
              <input
                v-model="state[role.key].read"
                type="checkbox"
                class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
                @change="syncDraftsFromState"
              />
              <span>Read</span>
            </span>
            <span class="font-mono text-xs text-stone-400">4</span>
          </label>
          <label class="flex items-center justify-between gap-2 text-sm text-stone-800 dark:text-stone-200">
            <span class="flex items-center gap-2">
              <input
                v-model="state[role.key].write"
                type="checkbox"
                class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
                @change="syncDraftsFromState"
              />
              <span>Write</span>
            </span>
            <span class="font-mono text-xs text-stone-400">2</span>
          </label>
          <label class="flex items-center justify-between gap-2 text-sm text-stone-800 dark:text-stone-200">
            <span class="flex items-center gap-2">
              <input
                v-model="state[role.key].execute"
                type="checkbox"
                class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
                @change="syncDraftsFromState"
              />
              <span>Execute</span>
            </span>
            <span class="font-mono text-xs text-stone-400">1</span>
          </label>
        </fieldset>
      </div>

      <div class="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-stone-300/80 pt-4 dark:border-stone-800">
        <span class="font-mono text-xs tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Special bits
        </span>
        <label class="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-200">
          <input
            v-model="state.setuid"
            type="checkbox"
            class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            @change="syncDraftsFromState"
          />
          <span>Setuid <span class="font-mono text-xs text-stone-400">(4)</span></span>
        </label>
        <label class="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-200">
          <input
            v-model="state.setgid"
            type="checkbox"
            class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            @change="syncDraftsFromState"
          />
          <span>Setgid <span class="font-mono text-xs text-stone-400">(2)</span></span>
        </label>
        <label class="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-200">
          <input
            v-model="state.sticky"
            type="checkbox"
            class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            @change="syncDraftsFromState"
          />
          <span>Sticky bit <span class="font-mono text-xs text-stone-400">(1)</span></span>
        </label>
      </div>

      <section class="flex flex-col gap-3 rounded-md border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950/60">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
            Command
          </span>
          <CopyButton :text="command" label="Copy command" />
        </div>
        <p class="break-all font-mono text-sm font-semibold text-stone-950 dark:text-white">
          {{ command }}
        </p>
        <div class="flex flex-wrap items-center gap-4 pt-1">
          <label :for="pathId" class="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
            <span>Path</span>
            <input
              :id="pathId"
              v-model="targetPath"
              type="text"
              spellcheck="false"
              class="w-44 rounded-md border border-stone-300 bg-white px-2.5 py-1 font-mono text-xs text-stone-900 focus:border-accent-600 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </label>
          <label :for="recursiveId" class="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
            <input
              :id="recursiveId"
              v-model="recursive"
              type="checkbox"
              class="size-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500"
            />
            <span>Recursive (<code class="font-mono">-R</code>)</span>
          </label>
        </div>
      </section>

      <section class="flex flex-col gap-3 border-t border-stone-300/80 pt-5 dark:border-stone-800">
        <h2 class="font-mono text-xs font-medium tracking-[0.14em] text-stone-500 uppercase dark:text-stone-400">
          Common presets
        </h2>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            v-for="preset in CHMOD_PRESETS"
            :key="preset.octal"
            type="button"
            :class="[
              'flex items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500',
              octal.short === preset.octal
                ? 'border-accent-600 bg-accent-50 dark:border-accent-400 dark:bg-accent-950/50'
                : 'border-stone-200 bg-white hover:border-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-500',
            ]"
            @click="selectPreset(preset.octal)"
          >
            <span class="font-mono text-sm font-bold text-stone-950 dark:text-white">{{ preset.label }}</span>
            <span class="truncate text-xs text-stone-600 dark:text-stone-400">{{ preset.description }}</span>
          </button>
        </div>
      </section>
    </div>
  </ToolLayout>
</template>
