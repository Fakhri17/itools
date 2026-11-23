import { compressImage, type CompressRequest, type CompressResult } from '@/lib/imageCompress'
import { handleWorkerRequests } from '@/lib/workerClient'

handleWorkerRequests<CompressRequest, CompressResult>((request) => compressImage(request))
