import { useState, type FormEvent } from 'react'
import { access, api } from '../api'
import { Button, Field, Problem } from '../components'
import { useAction } from '../hooks'

export function Login({ onSuccess }: { onSuccess: () => void }) {
  const [code, setCode] = useState('')
  const { busy, error, run } = useAction()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void run(async () => {
      access.set(code.trim())
      try {
        await api.checkAccess()
      } catch (e) {
        access.clear()
        throw e
      }
      onSuccess()
    })
  }

  return (
    <main className="login">
      <form className="card" onSubmit={submit}>
        <h1>Bolkar</h1>
        <p className="muted">Block office dashboard</p>
        <Field label="Office access code">
          <input type="password" value={code} onChange={(e) => setCode(e.target.value)} autoFocus required />
        </Field>
        <Problem message={error} />
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Checking…' : 'Open dashboard'}
        </Button>
      </form>
    </main>
  )
}
