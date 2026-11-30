import type { Bucket, LocalText, Status } from './types'

export const text = (value: LocalText) => value.en || value.hinglish || value.hi || ''

export const label = (id: string) => {
  const words = id.replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export const targetLabel = (target: string) => label(target.replace(/^(field|doc):/, ''))

export const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Money and grouped numbers, as printed on the papers. */
export function value(key: string, raw: unknown): string {
  if (raw === null || raw === undefined) return 'Not found'
  if (key === 'income' || key.endsWith('.income')) return `₹${Number(raw).toLocaleString('en-IN')}`
  if (['aadhaar', 'bank_account', 'number'].includes(key)) return String(raw).replace(/(.{4})(?=.)/g, '$1 ')
  return String(raw)
}

export const BUCKETS: { id: Bucket; title: string }[] = [
  { id: 'eligible', title: 'Eligible' },
  { id: 'needs_correction', title: 'Needs correction' },
  { id: 'not_eligible', title: 'Not eligible' },
]

export const bucketTitle = (bucket: Bucket) => BUCKETS.find((b) => b.id === bucket)!.title

export const STATUS_TITLE: Record<Status, string> = {
  submitted: 'Waiting for review',
  approved: 'Approved',
  rejected: 'Rejected',
  correction: 'With citizen',
}

export const LANGUAGE: Record<string, string> = { hi: 'Hindi', en: 'English', hinglish: 'Hinglish' }
