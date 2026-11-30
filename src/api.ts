import type { Action, Application, AuditEntry, Scheme } from './types'

const BASE = `${import.meta.env.VITE_API_URL ?? 'http://localhost:8000'}/api/official`
const CODE_KEY = 'bolkar-official-code'

/** The access code lives only in this browser tab. */
export const access = {
  get: () => sessionStorage.getItem(CODE_KEY) ?? '',
  set: (code: string) => sessionStorage.setItem(CODE_KEY, code),
  clear: () => sessionStorage.removeItem(CODE_KEY),
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(BASE + path, {
      ...init,
      headers: { 'X-Official-Code': access.get(), ...init.headers },
    })
  } catch {
    throw new ApiError(0, 'The server could not be reached. Check that the backend is running.')
  }
  if (!response.ok) throw new ApiError(response.status, await errorMessage(response))
  return (response.status === 204 ? undefined : await response.json()) as T
}

async function errorMessage(response: Response): Promise<string> {
  const body = await response.json().catch(() => null)
  if (typeof body?.detail === 'string') return body.detail
  if (Array.isArray(body?.detail)) {
    return body.detail.map((d: { loc: string[]; msg: string }) => `${d.loc.slice(1).join(' › ')}: ${d.msg}`).join('. ')
  }
  return 'Something went wrong. Please try again.'
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export interface DecisionInput {
  action: Action
  version: number
  findings: string[]
  targets: string[]
  note: string
}

export const api = {
  checkAccess: () => request<void>('/session'),
  applications: () => request<Application[]>('/applications'),
  decide: (id: string, input: DecisionInput) => request<Application>(`/applications/${id}/decision`, json('POST', input)),
  schemes: () => request<Scheme[]>('/schemes'),
  saveScheme: (scheme: Scheme) => request<Scheme>(`/schemes/${scheme.id}`, json('PUT', scheme)),
  publishScheme: (id: string) => request<Scheme>(`/schemes/${id}/publish`, { method: 'POST' }),
  extractScheme: (form: File, eligibility: File) => {
    const body = new FormData()
    body.append('form', form)
    body.append('eligibility', eligibility)
    return request<Scheme>('/schemes/extract', { method: 'POST', body })
  },
  audit: () => request<AuditEntry[]>('/audit'),
  resetDemo: () => request<void>('/demo/reset', { method: 'POST' }),
}
