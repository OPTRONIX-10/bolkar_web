import { api } from '../api'
import { Card, Empty, PageHeader, Problem } from '../components'
import { label, when } from '../format'
import { useLoad } from '../hooks'

export function Audit() {
  const { data, error } = useLoad(api.audit, 5000)
  return (
    <>
      <PageHeader title="Audit log" subtitle="Every extraction, interpretation and decision. Identity numbers are masked." />
      <Problem message={error} />
      <Card>
        {data?.length === 0 && <Empty>Nothing has been logged yet</Empty>}
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Event</th>
              <th>Engine</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((entry) => (
              <tr key={entry.id}>
                <td>{when(entry.at)}</td>
                <td>{label(entry.event)}</td>
                <td>{entry.engine}</td>
                <td>
                  <code>{JSON.stringify(entry.body)}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  )
}
