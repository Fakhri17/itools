import { runRegexTask, type RegexTask, type RegexTaskResult } from '@/lib/regexTester'
import { handleWorkerRequests } from '@/lib/workerClient'

handleWorkerRequests<RegexTask, RegexTaskResult>((task) => runRegexTask(task))
