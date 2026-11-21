export interface Debounced<TArgs extends unknown[]> {
  (...args: TArgs): void
  cancel(): void
}

export function debounce<TArgs extends unknown[]>(
  fn: (...args: TArgs) => void,
  wait: number,
): Debounced<TArgs> {
  let timer: ReturnType<typeof setTimeout> | undefined

  const debounced = (...args: TArgs): void => {
    if (timer !== undefined) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
      fn(...args)
    }, wait)
  }

  debounced.cancel = (): void => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }

  return debounced
}
