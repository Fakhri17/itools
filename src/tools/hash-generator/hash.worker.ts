import { hashFile, type HashResults } from '@/lib/hash'
import { handleWorkerRequests } from '@/lib/workerClient'

handleWorkerRequests<File, HashResults>((file) => hashFile(file))
