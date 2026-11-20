<script setup lang="ts">
import { computed, useId } from 'vue'
import CopyButton from './CopyButton.vue'

const props = withDefaults(
  defineProps<{
    modelValue: string
    label?: string
    placeholder?: string
    readonly?: boolean
    rows?: number
    error?: boolean
    showClear?: boolean
    showCopy?: boolean
  }>(),
  {
    label: '',
    placeholder: '',
    readonly: false,
    rows: 8,
    error: false,
    showClear: true,
    showCopy: true,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  clear: []
}>()

const textareaId = useId()

const charCount = computed(() => props.modelValue.length)

function onInput(event: Event): void {
  const target = event.target as HTMLTextAreaElement
  emit('update:modelValue', target.value)
}

function handleClear(): void {
  emit('update:modelValue', '')
  emit('clear')
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <label
        v-if="label"
        :for="textareaId"
        class="text-sm font-medium text-slate-700 dark:text-slate-200"
      >
        {{ label }}
      </label>
      <div class="ml-auto flex items-center gap-1.5">
        <span class="text-xs text-slate-500 dark:text-slate-400">
          {{ charCount.toLocaleString('id-ID') }} karakter
        </span>
        <CopyButton v-if="showCopy" :text="modelValue" />
        <button
          v-if="showClear && !readonly"
          type="button"
          :disabled="!modelValue"
          class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          @click="handleClear"
        >
          Hapus
        </button>
      </div>
    </div>
    <textarea
      :id="textareaId"
      :value="modelValue"
      :placeholder="placeholder"
      :readonly="readonly"
      :rows="rows"
      spellcheck="false"
      :class="[
        'w-full rounded-xl border bg-white p-3.5 font-mono text-sm leading-relaxed text-slate-900 transition placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500',
        readonly ? 'bg-slate-50 dark:bg-slate-900/60' : '',
        error
          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-600'
          : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700',
      ]"
      @input="onInput"
    />
  </div>
</template>
