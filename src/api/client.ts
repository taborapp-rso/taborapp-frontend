import { config } from '../config'

/** Error in the uniform API shape: {"error": {"code": "...", "message": "..."}}. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

let tokenProvider: () => string | undefined = () => undefined

export function setTokenProvider(provider: () => string | undefined): void {
  tokenProvider = provider
}

interface RequestOptions {
  method?: string
  body?: unknown
  formData?: FormData
  query?: Record<string, string | number | boolean | undefined | null>
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const qs = params.toString()
  return `${config.apiBaseUrl}${path}${qs ? `?${qs}` : ''}`
}

async function send(path: string, options: RequestOptions = {}): Promise<Response> {
  const headers: Record<string, string> = {}
  const token = tokenProvider()
  if (token) headers.Authorization = `Bearer ${token}`
  let body: BodyInit | undefined
  if (options.formData) {
    body = options.formData
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }
  let response: Response
  try {
    response = await fetch(buildUrl(path, options.query), { method: options.method ?? 'GET', headers, body })
  } catch {
    throw new ApiError(0, 'network_error', 'Strežnik ni dosegljiv. Preverite povezavo in poskusite znova.')
  }
  if (!response.ok) {
    let code = 'http_error'
    let message = `Napaka ${response.status}.`
    try {
      const data = await response.json()
      if (data?.error) {
        code = data.error.code ?? code
        message = data.error.message ?? message
      }
    } catch {
      if (response.status >= 502) message = 'Storitev trenutno ni na voljo. Poskusite kasneje.'
    }
    throw new ApiError(response.status, code, message)
  }
  return response
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

/** Downloads a protected file (CSV export) - a plain link could not send the Authorization header. */
export async function download(path: string, filename: string): Promise<void> {
  const response = await send(path)
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
