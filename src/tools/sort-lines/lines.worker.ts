import { processLines, type LineToolResult, type LineToolTask } from '@/lib/lineTools'
import { handleWorkerRequests } from '@/lib/workerClient'

handleWorkerRequests<LineToolTask, LineToolResult>((task) => processLines(task))
