interface WorkerRequest<TPayload> {
  id: number
  payload: TPayload
}

type WorkerResponse<TResult> =
  | { id: number; ok: true; result: TResult }
  | { id: number; ok: false; error: string }

interface PendingTask<TResult> {
  resolve: (value: TResult) => void
  reject: (reason: Error) => void
}

export interface WorkerClient<TPayload, TResult> {
  run(payload: TPayload): Promise<TResult>
  cancel(): void
  dispose(): void
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

export function createWorkerClient<TPayload, TResult>(
  createWorker: () => Worker,
): WorkerClient<TPayload, TResult> {
  let worker: Worker | null = null
  let nextId = 0
  const pending = new Map<number, PendingTask<TResult>>()

  function rejectAll(reason: Error): void {
    for (const task of pending.values()) task.reject(reason)
    pending.clear()
  }

  function dispose(): void {
    worker?.terminate()
    worker = null
  }

  function getWorker(): Worker {
    if (worker) return worker

    const instance = createWorker()
    instance.addEventListener('message', (event: MessageEvent<WorkerResponse<TResult>>) => {
      const response = event.data
      const task = pending.get(response.id)
      if (!task) return
      pending.delete(response.id)
      if (response.ok) task.resolve(response.result)
      else task.reject(new Error(response.error))
    })
    instance.addEventListener('error', (event) => {
      event.preventDefault()
      dispose()
      rejectAll(new Error('The background process failed to run. Please try again.'))
    })

    worker = instance
    return instance
  }

  function run(payload: TPayload): Promise<TResult> {
    return new Promise<TResult>((resolve, reject) => {
      const id = ++nextId
      pending.set(id, { resolve, reject })
      const request: WorkerRequest<TPayload> = { id, payload }
      getWorker().postMessage(request)
    })
  }

  // Terminating is the only way to stop a busy worker; it is recreated lazily on the next run.
  function cancel(): void {
    if (pending.size === 0) return
    dispose()
    rejectAll(new DOMException('Proses dibatalkan.', 'AbortError'))
  }

  return { run, cancel, dispose }
}

export function handleWorkerRequests<TPayload, TResult>(
  handler: (payload: TPayload) => TResult | Promise<TResult>,
): void {
  self.addEventListener('message', async (event: MessageEvent<WorkerRequest<TPayload>>) => {
    const { id, payload } = event.data
    let response: WorkerResponse<TResult>
    try {
      response = { id, ok: true, result: await handler(payload) }
    } catch (error: unknown) {
      response = {
        id,
        ok: false,
        error: error instanceof Error ? error.message : 'An error occurred while processing the data.',
      }
    }
    self.postMessage(response)
  })
}
