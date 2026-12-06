import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export type AppErrorKind = 'chunk' | 'runtime'

export interface AppErrorState {
  kind: AppErrorKind
  title: string
  message: string
}

export const useAppErrorStore = defineStore('appError', () => {
  const current = ref<AppErrorState | null>(null)

  const hasError = computed(() => current.value !== null)

  function setChunkError(): void {
    current.value = {
      kind: 'chunk',
      title: 'Could not load this page',
      message:
        'A newer version of itools may have been deployed, or your connection dropped before this tool finished loading.',
    }
  }

  function setRuntimeError(): void {
    current.value = {
      kind: 'runtime',
      title: 'Something went wrong',
      message:
        'This tool ran into an unexpected error. You can retry, reload the page, or switch to another tool.',
    }
  }

  function clear(): void {
    current.value = null
  }

  return {
    current,
    hasError,
    setChunkError,
    setRuntimeError,
    clear,
  }
})
