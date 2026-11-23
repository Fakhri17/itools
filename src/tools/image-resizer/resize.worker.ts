import type { CompressResult } from '@/lib/imageCompress'
import { resizeImage, type ResizeRequest } from '@/lib/imageResize'
import { handleWorkerRequests } from '@/lib/workerClient'

handleWorkerRequests<ResizeRequest, CompressResult>((request) => resizeImage(request))
