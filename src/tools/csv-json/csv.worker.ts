import { runCsvTask, type CsvTask, type CsvTaskResult } from '@/lib/csv'
import { handleWorkerRequests } from '@/lib/workerClient'

handleWorkerRequests<CsvTask, CsvTaskResult>((task) => runCsvTask(task))
