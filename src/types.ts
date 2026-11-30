/** Mirrors the backend models in `bolkar_backend/domain/models.py`. */
export type LocalText = Record<string, string>
export type Bucket = 'eligible' | 'needs_correction' | 'not_eligible'
export type Severity = 'not_eligible' | 'needs_correction'
export type Status = 'submitted' | 'approved' | 'rejected' | 'correction'
export type Action = 'approve' | 'reject' | 'correction'

export interface Finding {
  rule_id: string
  label: string
  severity: Severity
  source_document: string
  target: string
  actual: unknown
  message: LocalText
}

export interface DocumentData {
  type: string
  source: string
  values: Record<string, string | number>
  extracted_by: string
  confirmed: boolean
}

export interface Discrepancy {
  field: string
  document: string
  spoken: unknown
  in_document: unknown
  chosen: string
}

export interface Decision {
  action: Action
  reason: LocalText
  targets: string[]
  at: string
}

export interface Application {
  id: string
  reference: string
  scheme_id: string
  scheme_name: LocalText
  language: string
  values: Record<string, string | number>
  documents: Record<string, DocumentData>
  discrepancies: Discrepancy[]
  findings: Finding[]
  bucket: Bucket
  status: Status
  version: number
  decisions: Decision[]
  submitted_at: string
}

export const FIELD_TYPES = ['name', 'age', 'choice', 'district', 'money', 'digits', 'ifsc', 'text'] as const
export const RULE_OPS = ['gte', 'lte', 'gt', 'lt', 'eq', 'in_state', 'max_age_days'] as const

export interface Choice {
  value: string
  label: LocalText
  aliases: string[]
}

export interface FieldSpec {
  id: string
  type: (typeof FIELD_TYPES)[number]
  label: LocalText
  question: LocalText
  icon: string
  section: string
  aliases: string[]
  min_digits: number | null
  max_digits: number | null
  choices: Choice[]
}

export interface DocumentSpec {
  id: string
  label: LocalText
  icon: string
  aliases: string[]
  cross_checks: Record<string, string>
}

export interface Rule {
  id: string
  label: string
  fact: string
  op: (typeof RULE_OPS)[number]
  value: string | number
  severity: Severity
  source_document: string
  message: LocalText
}

export interface Scheme {
  id: string
  name: LocalText
  aliases: string[]
  state: string
  fields: FieldSpec[]
  documents: DocumentSpec[]
  rules: Rule[]
  status: 'draft' | 'published'
  extracted_by: string
  updated_at: string
}

export interface AuditEntry {
  id: number
  at: string
  event: string
  engine: string
  body: Record<string, unknown>
}
