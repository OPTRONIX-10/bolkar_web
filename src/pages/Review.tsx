import { useState } from 'react'
import { api } from '../api'
import { Badge, Button, Card, Check, Details, Field, PageHeader, Problem } from '../components'
import { bucketTitle, label, LANGUAGE, STATUS_TITLE, targetLabel, text, value, when } from '../format'
import { useAction } from '../hooks'
import type { Action, Application, Finding } from '../types'

interface Props {
  application: Application
  onBack: () => void
  onDecided: () => Promise<void>
}

export function Review({ application: a, onBack, onDecided }: Props) {
  return (
    <>
      <PageHeader title={String(a.values.full_name ?? a.reference)} subtitle={`${a.reference} · ${text(a.scheme_name)}`}>
        <Badge tone={a.bucket}>{bucketTitle(a.bucket)}</Badge>
        <Badge tone={a.status}>{STATUS_TITLE[a.status]}</Badge>
        <Button onClick={onBack}>Back to list</Button>
      </PageHeader>
      <div className="review">
        <div className="stack">
          <Card title="Rule check">
            {a.findings.length === 0 && <p>All published rules passed.</p>}
            {a.findings.map((f) => (
              <FailedRule key={f.rule_id} finding={f} />
            ))}
          </Card>
          <Card title="Confirmed answers">
            <Details rows={Object.entries(a.values).map(([k, v]) => [label(k), value(k, v)])} />
          </Card>
          {Object.entries(a.documents).map(([id, doc]) => (
            <Card key={id} title={label(id)} actions={<Badge tone="neutral">{`${label(doc.source)} · ${doc.extracted_by}`}</Badge>}>
              <Details rows={Object.entries(doc.values).map(([k, v]) => [label(k), value(k, v)])} />
            </Card>
          ))}
          {a.discrepancies.length > 0 && (
            <Card title="Differences the citizen settled">
              <Details
                rows={a.discrepancies.map((d) => [
                  `${label(d.field)} vs ${label(d.document)}`,
                  `Said ${value(d.field, d.spoken)}, paper shows ${value(d.field, d.in_document)}. Chose the ${d.chosen} value.`,
                ])}
              />
            </Card>
          )}
        </div>
        <div className="stack">
          {/* A resubmission is a new review, so its form starts fresh. */}
          <DecisionCard key={`${a.version}-${a.status}`} application={a} onDecided={onDecided} />
          {a.decisions.length > 0 && (
            <Card title="History">
              {a.decisions.map((d) => (
                <div key={d.at} className="history">
                  <strong>{label(d.action)}</strong>
                  <span className="muted">{when(d.at)}</span>
                  <p>{text(d.reason) || 'No reason given'}</p>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    </>
  )
}

function FailedRule({ finding: f }: { finding: Finding }) {
  return (
    <div className="failed-rule">
      <div className="row between">
        <strong>{f.label}</strong>
        <Badge tone={f.severity}>{bucketTitle(f.severity)}</Badge>
      </div>
      <Details
        rows={[
          ['Document', label(f.source_document)],
          ['Value found', value(f.rule_id.includes('income_limit') ? 'income' : '', f.actual)],
          ['Rule', f.rule_id],
        ]}
      />
    </div>
  )
}

function toggle(list: string[], item: string, on: boolean) {
  return on ? [...list, item] : list.filter((x) => x !== item)
}

function DecisionCard({ application: a, onDecided }: { application: Application; onDecided: () => Promise<void> }) {
  const [findings, setFindings] = useState(a.findings.map((f) => f.rule_id))
  const [targets, setTargets] = useState([...new Set(a.findings.map((f) => f.target))])
  const [note, setNote] = useState('')
  const { busy, error, run } = useAction()

  if (a.status !== 'submitted') {
    return (
      <Card title="Decision">
        <p>{a.status === 'correction' ? 'Waiting for the citizen to correct and resubmit.' : `This application is ${a.status}.`}</p>
      </Card>
    )
  }

  const chosen = a.findings.filter((f) => findings.includes(f.rule_id))
  const hasReason = chosen.length > 0 || note.trim() !== ''
  const decide = (action: Action) =>
    run(async () => {
      // An approval does not read out the failed rules.
      await api.decide(a.id, { action, version: a.version, findings: action === 'approve' ? [] : findings, targets, note })
      await onDecided()
    })
  const targetChoices = [...Object.keys(a.documents).map((id) => `doc:${id}`), ...Object.keys(a.values).map((id) => `field:${id}`)]

  return (
    <Card title="Decision">
      {a.findings.length > 0 && (
        <fieldset>
          <legend>Reason to speak</legend>
          {a.findings.map((f) => (
            <Check
              key={f.rule_id}
              label={f.label}
              checked={findings.includes(f.rule_id)}
              onChange={(on) => setFindings(toggle(findings, f.rule_id, on))}
            />
          ))}
        </fieldset>
      )}
      <Field label="Note to the citizen (optional)">
        <textarea rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <fieldset>
        <legend>What the citizen must correct</legend>
        <div className="scroll">
          {targetChoices.map((t) => (
            <Check key={t} label={targetLabel(t)} checked={targets.includes(t)} onChange={(on) => setTargets(toggle(targets, t, on))} />
          ))}
        </div>
      </fieldset>
      <div className="spoken">
        <span className="muted">The citizen will hear, in {LANGUAGE[a.language] ?? a.language}</span>
        <p>{[...chosen.map((f) => f.message[a.language] ?? text(f.message)), note].filter(Boolean).join(' ') || 'Choose a rule or write a note.'}</p>
      </div>
      <Problem message={error} />
      <div className="actions">
        <Button variant="primary" disabled={busy || !hasReason || targets.length === 0} onClick={() => void decide('correction')}>
          Request correction
        </Button>
        <Button disabled={busy} onClick={() => void decide('approve')}>
          Approve
        </Button>
        <Button variant="danger" disabled={busy || !hasReason} onClick={() => void decide('reject')}>
          Reject
        </Button>
      </div>
    </Card>
  )
}
