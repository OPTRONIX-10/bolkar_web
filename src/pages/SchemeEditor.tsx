import { useState } from 'react'
import { api } from '../api'
import { Badge, Button, Card, Check, Field, PageHeader, Problem } from '../components'
import { label, text } from '../format'
import { useAction } from '../hooks'
import { FIELD_TYPES, RULE_OPS, type DocumentSpec, type FieldSpec, type LocalText, type Rule, type Scheme } from '../types'

const OP_TEXT: Record<Rule['op'], string> = {
  gte: 'at least',
  lte: 'at most',
  gt: 'more than',
  lt: 'less than',
  eq: 'equal to',
  in_state: 'is in state',
  max_age_days: 'days old or newer',
}
const LANGUAGES = [
  ['en', 'English'],
  ['hi', 'Hindi'],
  ['hinglish', 'Hinglish'],
] as const

export function SchemeEditor({ scheme, onClose }: { scheme: Scheme; onClose: () => void }) {
  const [draft, setDraft] = useState(scheme)
  const [saved, setSaved] = useState(scheme)
  const [view, setView] = useState<'form' | 'json'>('form')
  const [json, setJson] = useState('')
  const [reviewed, setReviewed] = useState(false)
  const { busy, error, run, setError } = useAction()

  const change = (patch: Partial<Scheme>) => {
    setDraft({ ...draft, ...patch })
    setReviewed(false)
  }

  const currentDraft = (): Scheme | undefined => {
    if (view === 'form') return draft
    try {
      return { ...JSON.parse(json), id: scheme.id }
    } catch {
      setError('The JSON is not valid. Check for a missing comma or bracket.')
    }
  }

  const switchView = () => {
    const current = currentDraft()
    if (!current) return
    setError('')
    if (view === 'form') setJson(JSON.stringify(current, null, 2))
    else setDraft(current)
    setView(view === 'form' ? 'json' : 'form')
  }

  const save = async () => {
    const current = currentDraft()
    if (!current) return false
    const result = await api.saveScheme(current)
    setDraft(result)
    setSaved(result)
    setJson(JSON.stringify(result, null, 2))
    return true
  }

  const publish = () =>
    run(async () => {
      if (!(await save())) return
      await api.publishScheme(scheme.id)
      onClose()
    })

  return (
    <>
      <PageHeader title={text(draft.name) || 'New scheme'} subtitle={`Extracted by ${scheme.extracted_by}`}>
        <Badge tone={saved.status}>{label(saved.status)}</Badge>
        <Button onClick={switchView}>{view === 'form' ? 'Edit as JSON' : 'Edit as form'}</Button>
        <Button onClick={onClose}>Back to schemes</Button>
      </PageHeader>
      {view === 'json' ? (
        <textarea
          className="json"
          aria-label="Scheme JSON"
          spellCheck={false}
          value={json}
          onChange={(e) => {
            setJson(e.target.value)
            setReviewed(false)
          }}
        />
      ) : (
        <div className="stack">
          <Card title="Scheme">
            <LocalInputs value={draft.name} name="Name" onChange={(name) => change({ name })} />
            <Field label="Words citizens may say (comma separated)">
              <input value={draft.aliases.join(', ')} onChange={(e) => change({ aliases: e.target.value.split(',').map((x) => x.trim()) })} />
            </Field>
          </Card>
          <ListCard
            title="Questions"
            items={draft.fields}
            create={newField}
            onChange={(fields) => change({ fields })}
            render={(item, set) => <FieldInputs field={item} onChange={set} />}
          />
          <ListCard
            title="Required documents"
            items={draft.documents}
            create={newDocument}
            onChange={(documents) => change({ documents })}
            render={(item, set) => (
              <>
                <IdInput value={item.id} onChange={(id) => set({ ...item, id })} />
                <LocalInputs value={item.label} name="Label" onChange={(value) => set({ ...item, label: value })} />
              </>
            )}
          />
          <ListCard
            title="Eligibility rules"
            items={draft.rules}
            create={newRule}
            onChange={(rules) => change({ rules })}
            render={(item, set) => <RuleInputs rule={item} scheme={draft} onChange={set} />}
          />
        </div>
      )}
      <footer className="save-bar">
        <Problem message={error} />
        <div className="row between">
          <Check label="I have reviewed every question, document and rule" checked={reviewed} onChange={setReviewed} />
          <div className="row">
            <Button disabled={busy} onClick={() => void run(async () => void (await save()))}>
              Save draft
            </Button>
            <Button variant="primary" disabled={busy || !reviewed} onClick={() => void publish()}>
              Publish
            </Button>
          </div>
        </div>
      </footer>
    </>
  )
}

interface ListProps<T> {
  title: string
  items: T[]
  create: () => T
  onChange: (items: T[]) => void
  render: (item: T, set: (item: T) => void) => React.ReactNode
}

function ListCard<T extends { id: string }>({ title, items, create, onChange, render }: ListProps<T>) {
  return (
    <Card title={title} actions={<Button onClick={() => onChange([...items, create()])}>Add</Button>}>
      {items.map((item, index) => (
        <details key={index} className="item">
          <summary>{label(item.id)}</summary>
          <div className="grid">{render(item, (next) => onChange(items.map((x, i) => (i === index ? next : x))))}</div>
          <Button variant="danger" onClick={() => onChange(items.filter((_, i) => i !== index))}>
            Remove
          </Button>
        </details>
      ))}
    </Card>
  )
}

function IdInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Field label="Id">
      <input value={value} onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))} />
    </Field>
  )
}

function LocalInputs({ name, value, onChange }: { name: string; value: LocalText; onChange: (value: LocalText) => void }) {
  return (
    <div className="local">
      {LANGUAGES.map(([id, language]) => (
        <Field key={id} label={`${name} (${language})`}>
          <input lang={id === 'hi' ? 'hi' : 'en'} value={value[id] ?? ''} onChange={(e) => onChange({ ...value, [id]: e.target.value })} />
        </Field>
      ))}
    </div>
  )
}

interface SelectProps {
  name: string
  value: string
  options: readonly string[]
  show?: (option: string) => string
  onChange: (value: string) => void
}

function Select({ name, value, options, show = label, onChange }: SelectProps) {
  return (
    <Field label={name}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {!options.includes(value) && <option value={value}>{value || 'Choose'}</option>}
        {options.map((o) => (
          <option key={o} value={o}>
            {show(o)}
          </option>
        ))}
      </select>
    </Field>
  )
}

function FieldInputs({ field, onChange }: { field: FieldSpec; onChange: (field: FieldSpec) => void }) {
  const number = (value: string) => (value ? Number(value) : null)
  const setChoices = (value: string) =>
    onChange({
      ...field,
      choices: value.split(',').map((part) => {
        const english = part.trim()
        return field.choices.find((c) => c.label.en === english) ?? { value: english.toLowerCase(), label: { en: english }, aliases: [] }
      }),
    })
  return (
    <>
      <IdInput value={field.id} onChange={(id) => onChange({ ...field, id })} />
      <Select name="Type" value={field.type} options={FIELD_TYPES} onChange={(t) => onChange({ ...field, type: t as FieldSpec['type'] })} />
      {field.type === 'digits' && (
        <>
          <Field label="Fewest digits">
            <input type="number" min={1} max={20} value={field.min_digits ?? ''} onChange={(e) => onChange({ ...field, min_digits: number(e.target.value) })} />
          </Field>
          <Field label="Most digits">
            <input type="number" min={1} max={20} value={field.max_digits ?? ''} onChange={(e) => onChange({ ...field, max_digits: number(e.target.value) })} />
          </Field>
        </>
      )}
      {field.type === 'choice' && (
        <Field label="Choices in English (comma separated)">
          <input value={field.choices.map((c) => c.label.en ?? c.value).join(', ')} onChange={(e) => setChoices(e.target.value)} />
        </Field>
      )}
      <LocalInputs name="Label" value={field.label} onChange={(value) => onChange({ ...field, label: value })} />
      <LocalInputs name="Spoken question" value={field.question} onChange={(question) => onChange({ ...field, question })} />
    </>
  )
}

const DOCUMENT_FACTS = ['full_name', 'date_of_birth', 'income', 'issue_date', 'number', 'ifsc', 'state']

function RuleInputs({ rule, scheme, onChange }: { rule: Rule; scheme: Scheme; onChange: (rule: Rule) => void }) {
  const facts = [...scheme.fields.map((f) => f.id), ...scheme.documents.flatMap((d) => DOCUMENT_FACTS.map((k) => `doc.${d.id}.${k}`))]
  const setValue = (value: string) => onChange({ ...rule, value: /^\d+(\.\d+)?$/.test(value) ? Number(value) : value })
  return (
    <>
      <IdInput value={rule.id} onChange={(id) => onChange({ ...rule, id })} />
      <Field label="Rule name">
        <input value={rule.label} onChange={(e) => onChange({ ...rule, label: e.target.value })} />
      </Field>
      <Select
        name="Check"
        value={rule.fact}
        options={facts}
        show={(f) => (f.startsWith('doc.') ? f.split('.').slice(1).map(label).join(' › ') : label(f))}
        onChange={(fact) => onChange({ ...rule, fact })}
      />
      <Select name="Must be" value={rule.op} options={RULE_OPS} show={(o) => OP_TEXT[o as Rule['op']]} onChange={(o) => onChange({ ...rule, op: o as Rule['op'] })} />
      <Field label="Value">
        <input value={rule.value} onChange={(e) => setValue(e.target.value)} />
      </Field>
      <Select name="If it fails" value={rule.severity} options={['not_eligible', 'needs_correction']} onChange={(s) => onChange({ ...rule, severity: s as Rule['severity'] })} />
      <Select name="Source document" value={rule.source_document} options={scheme.documents.map((d) => d.id)} onChange={(d) => onChange({ ...rule, source_document: d })} />
      <LocalInputs name="Spoken reason" value={rule.message} onChange={(message) => onChange({ ...rule, message })} />
    </>
  )
}

const newField = (): FieldSpec => ({
  id: 'new_question', type: 'text', label: { en: 'New question' }, question: {}, icon: 'edit', section: 'personal',
  aliases: [], min_digits: null, max_digits: null, choices: [],
})
const newDocument = (): DocumentSpec => ({ id: 'new_document', label: { en: 'New document' }, icon: 'description', aliases: [], cross_checks: {} })
const newRule = (): Rule => ({
  id: 'new_rule', label: 'New rule', fact: '', op: 'gte', value: 0, severity: 'not_eligible', source_document: '', message: {},
})
