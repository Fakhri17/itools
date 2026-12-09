export type StatusCategory = '1xx' | '2xx' | '3xx' | '4xx' | '5xx'

export interface HttpStatusCode {
  code: number
  name: string
  category: StatusCategory
  summary: string
  usage: string
}

export const STATUS_CATEGORIES: readonly { id: StatusCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: '1xx', label: '1xx Info' },
  { id: '2xx', label: '2xx Success' },
  { id: '3xx', label: '3xx Redirect' },
  { id: '4xx', label: '4xx Client Error' },
  { id: '5xx', label: '5xx Server Error' },
]

export const HTTP_STATUS_CODES: readonly HttpStatusCode[] = [
  { code: 100, name: 'Continue', category: '1xx', summary: 'The server received the request headers and the client should proceed to send the body.', usage: 'Large uploads with Expect: 100-continue.' },
  { code: 101, name: 'Switching Protocols', category: '1xx', summary: 'The server agrees to switch protocols as requested by the Upgrade header.', usage: 'Upgrading an HTTP connection to WebSockets.' },
  { code: 103, name: 'Early Hints', category: '1xx', summary: 'Returns preliminary Link headers so the browser can preload assets while the response is being prepared.', usage: 'Preloading critical CSS/JS before the final HTML arrives.' },
  { code: 200, name: 'OK', category: '2xx', summary: 'The request succeeded.', usage: 'Standard response for successful GET, PUT, or POST requests.' },
  { code: 201, name: 'Created', category: '2xx', summary: 'The request succeeded and created one or more new resources.', usage: 'POST endpoints that create a database record or file.' },
  { code: 202, name: 'Accepted', category: '2xx', summary: 'The request has been accepted for processing, but processing is not complete.', usage: 'Async background jobs, queues, or webhooks.' },
  { code: 204, name: 'No Content', category: '2xx', summary: 'The request succeeded and there is no body to return.', usage: 'DELETE requests or updates where the client does not need a payload.' },
  { code: 206, name: 'Partial Content', category: '2xx', summary: 'The server is delivering only part of the resource due to a Range header.', usage: 'Video/audio streaming and resumable downloads.' },
  { code: 301, name: 'Moved Permanently', category: '3xx', summary: 'The requested resource has permanently moved to the URL in the Location header.', usage: 'Permanent SEO redirects (e.g. HTTP to HTTPS or renamed routes).' },
  { code: 302, name: 'Found', category: '3xx', summary: 'The resource temporarily resides at a different URL.', usage: 'Temporary redirects such as login flows.' },
  { code: 303, name: 'See Other', category: '3xx', summary: 'Directs the client to retrieve the resource at another URI using GET.', usage: 'Post/Redirect/Get pattern after form submission.' },
  { code: 304, name: 'Not Modified', category: '3xx', summary: 'The cached resource has not changed since the version specified by the client.', usage: 'Conditional caching with ETag or If-Modified-Since.' },
  { code: 307, name: 'Temporary Redirect', category: '3xx', summary: 'Temporary redirect that preserves the original HTTP method and body.', usage: 'Redirecting POST/PUT API calls without converting them to GET.' },
  { code: 308, name: 'Permanent Redirect', category: '3xx', summary: 'Permanent redirect that preserves the original HTTP method and body.', usage: 'Permanent API endpoint moves.' },
  { code: 400, name: 'Bad Request', category: '4xx', summary: 'The server could not understand the request due to invalid syntax or parameters.', usage: 'Malformed JSON, missing required fields, or invalid query syntax.' },
  { code: 401, name: 'Unauthorized', category: '4xx', summary: 'Authentication is required or the provided credentials are invalid.', usage: 'Missing or expired bearer token / session cookie.' },
  { code: 403, name: 'Forbidden', category: '4xx', summary: 'The client is authenticated but does not have permission to access this resource.', usage: 'Role-based access control denial or blocked IP.' },
  { code: 404, name: 'Not Found', category: '4xx', summary: 'The server cannot find the requested resource.', usage: 'Unknown route, deleted item, or hidden private resource.' },
  { code: 405, name: 'Method Not Allowed', category: '4xx', summary: 'The HTTP method is not supported for this endpoint.', usage: 'Sending POST to a read-only GET route.' },
  { code: 408, name: 'Request Timeout', category: '4xx', summary: 'The server timed out waiting for the client to finish sending the request.', usage: 'Slow or stalled client connections.' },
  { code: 409, name: 'Conflict', category: '4xx', summary: 'The request conflicts with the current state of the target resource.', usage: 'Duplicate email registration or optimistic locking mismatch.' },
  { code: 410, name: 'Gone', category: '4xx', summary: 'The resource is permanently removed and will not return.', usage: 'Retired API versions or intentionally deleted pages.' },
  { code: 413, name: 'Content Too Large', category: '4xx', summary: 'The request payload exceeds the size limit defined by the server.', usage: 'File uploads larger than allowed.' },
  { code: 415, name: 'Unsupported Media Type', category: '4xx', summary: 'The server refuses the payload format specified in Content-Type.', usage: 'Sending text/plain to an endpoint expecting application/json.' },
  { code: 418, name: "I'm a teapot", category: '4xx', summary: 'Defined in RFC 2324 as an April Fools joke for refusing to brew coffee with a teapot.', usage: 'Easter eggs and non-standard test responses.' },
  { code: 422, name: 'Unprocessable Content', category: '4xx', summary: 'The request syntax is valid, but semantic validation failed.', usage: 'REST API form/schema validation errors.' },
  { code: 429, name: 'Too Many Requests', category: '4xx', summary: 'The user sent too many requests in a given amount of time.', usage: 'API rate limiting (often paired with Retry-After header).' },
  { code: 500, name: 'Internal Server Error', category: '5xx', summary: 'The server encountered an unexpected condition that prevented it from fulfilling the request.', usage: 'Unhandled exceptions or misconfigured backend code.' },
  { code: 501, name: 'Not Implemented', category: '5xx', summary: 'The server does not support the functionality required to fulfill the request.', usage: 'Unsupported HTTP methods or unimplemented endpoints.' },
  { code: 502, name: 'Bad Gateway', category: '5xx', summary: 'A gateway or proxy received an invalid response from an upstream server.', usage: 'Nginx/Cloudflare unable to get a valid reply from an app server.' },
  { code: 503, name: 'Service Unavailable', category: '5xx', summary: 'The server is temporarily unable to handle the request due to overload or maintenance.', usage: 'Planned downtime or overloaded backend pools.' },
  { code: 504, name: 'Gateway Timeout', category: '5xx', summary: 'A gateway or proxy did not receive a timely response from an upstream server.', usage: 'Slow database queries or hanging upstream APIs behind a reverse proxy.' },
]

export function filterHttpStatusCodes(
  query: string,
  category: StatusCategory | 'all',
): HttpStatusCode[] {
  const normalized = query.trim().toLowerCase()
  return HTTP_STATUS_CODES.filter((item) => {
    if (category !== 'all' && item.category !== category) return false
    if (!normalized) return true
    return (
      String(item.code).includes(normalized) ||
      item.name.toLowerCase().includes(normalized) ||
      item.summary.toLowerCase().includes(normalized) ||
      item.usage.toLowerCase().includes(normalized)
    )
  })
}
