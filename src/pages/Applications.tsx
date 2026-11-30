import { useState } from 'react'
import { api } from '../api'
import { Badge, Button, Empty, PageHeader, Problem } from '../components'
import { BUCKETS, label, STATUS_TITLE, text, when } from '../format'
import { useAction, useLoad } from '../hooks'
import type { Application } from '../types'
import { Review } from './Review'

export function Applications() {
  const { data, error, reload } = useLoad(api.applications, 5000)
  const [selected, setSelected] = useState('')
  const reset = useAction()
  const open = data?.find((a) => a.id === selected)

  if (open) return <Review key={open.id} application={open} onBack={() => setSelected('')} onDecided={reload} />

  const resetDemo = () =>
    reset.run(async () => {
      await api.resetDemo()
      await reload()
    })

  return (
    <>
      <PageHeader title="Applications" subtitle="Sorted by the scheme's published rules">
        <Button onClick={() => void resetDemo()} disabled={reset.busy}>
          Reset demo application
        </Button>
      </PageHeader>
      <Problem message={error || reset.error} />
      <div className="columns">
        {BUCKETS.map((bucket) => (
          <Column
            key={bucket.id}
            tone={bucket.id}
            title={bucket.title}
            applications={data?.filter((a) => a.bucket === bucket.id) ?? []}
            onOpen={setSelected}
          />
        ))}
      </div>
    </>
  )
}

interface ColumnProps {
  tone: string
  title: string
  applications: Application[]
  onOpen: (id: string) => void
}

function Column({ tone, title, applications, onOpen }: ColumnProps) {
  return (
    <section className="column">
      <header className={`column-header ${tone}`}>
        <h2>{title}</h2>
        <span>{applications.length}</span>
      </header>
      {applications.length === 0 && <Empty>No applications here</Empty>}
      {applications.map((a) => (
        <button key={a.id} type="button" className="application" onClick={() => onOpen(a.id)}>
          <span className="row between">
            <strong>{String(a.values.full_name ?? a.reference)}</strong>
            <Badge tone={a.status}>{STATUS_TITLE[a.status]}</Badge>
          </span>
          <span className="muted">
            {a.reference} · {text(a.scheme_name)}
          </span>
          {a.findings.map((f) => (
            <span key={f.rule_id} className="failed">
              <strong>{f.label}</strong>
              <span>From {label(f.source_document)}</span>
            </span>
          ))}
          <span className="muted">
            {when(a.submitted_at)}
            {a.version > 1 && ` · Resubmission ${a.version - 1}`}
          </span>
        </button>
      ))}
    </section>
  )
}
