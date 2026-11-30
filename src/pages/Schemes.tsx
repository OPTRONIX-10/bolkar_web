import { useState, type FormEvent } from 'react'
import { api } from '../api'
import { Badge, Button, Card, Field, PageHeader, Problem } from '../components'
import { label, text, when } from '../format'
import { useAction, useLoad } from '../hooks'
import type { Scheme } from '../types'
import { SchemeEditor } from './SchemeEditor'

export function Schemes() {
  const { data, error, reload } = useLoad(api.schemes)
  const [open, setOpen] = useState<Scheme>()

  if (open) {
    const close = () => {
      setOpen(undefined)
      void reload()
    }
    return <SchemeEditor scheme={open} onClose={close} />
  }

  return (
    <>
      <PageHeader title="Schemes" subtitle="Only published schemes reach citizens" />
      <Problem message={error} />
      <div className="review">
        <Card title="All schemes">
          {data?.map((s) => (
            <button key={s.id} type="button" className="application" onClick={() => setOpen(s)}>
              <span className="row between">
                <strong>{text(s.name)}</strong>
                <Badge tone={s.status}>{label(s.status)}</Badge>
              </span>
              <span className="muted">
                {s.fields.length} questions · {s.documents.length} documents · {s.rules.length} rules
              </span>
              <span className="muted">
                Extracted by {s.extracted_by} · {when(s.updated_at)}
              </span>
            </button>
          ))}
        </Card>
        <UploadCard onExtracted={setOpen} />
      </div>
    </>
  )
}

function UploadCard({ onExtracted }: { onExtracted: (scheme: Scheme) => void }) {
  const [form, setForm] = useState<File>()
  const [eligibility, setEligibility] = useState<File>()
  const { busy, error, run } = useAction()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (form && eligibility) void run(async () => onExtracted(await api.extractScheme(form, eligibility)))
  }

  return (
    <Card title="Add a scheme">
      <form className="stack" onSubmit={submit}>
        <Field label="Application form (PDF)">
          <input type="file" accept="application/pdf" required onChange={(e) => setForm(e.target.files?.[0])} />
        </Field>
        <Field label="Eligibility document (PDF)">
          <input type="file" accept="application/pdf" required onChange={(e) => setEligibility(e.target.files?.[0])} />
        </Field>
        <p className="muted">Questions, documents and rules are extracted into a draft for you to review.</p>
        <Problem message={error} />
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Reading the documents…' : 'Extract draft'}
        </Button>
      </form>
    </Card>
  )
}
