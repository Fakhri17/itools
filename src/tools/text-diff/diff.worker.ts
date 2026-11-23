import { computeDiff, type DiffRequest, type DiffResult } from '@/lib/textDiff'
import { handleWorkerRequests } from '@/lib/workerClient'

handleWorkerRequests<DiffRequest, DiffResult>((request) => computeDiff(request))
