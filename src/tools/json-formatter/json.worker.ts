import { runJsonTask, type JsonTask, type JsonTaskResult } from '@/lib/jsonFormatter'
import { handleWorkerRequests } from '@/lib/workerClient'

handleWorkerRequests<JsonTask, JsonTaskResult>((task) => runJsonTask(task))
