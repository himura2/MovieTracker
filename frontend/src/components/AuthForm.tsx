import { useState, type ReactNode } from 'react'
type Props = {
  title: string
  submitLabel: string
  onSubmit: (email: string, password: string) => Promise<void>
  footer?: ReactNode
}
export function AuthForm({ title, submitLabel, onSubmit, footer }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className='card' style={{ maxWidth: 520, margin: '30px auto' }}>
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      <p className='muted' style={{ marginTop: -8 }}>
        Учебная версия: пароль отправляется по HTTPS в реальных развёртываниях.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setError(null)
          setLoading(true)
          try {
            await onSubmit(email, password)
          } catch (err: any) {
            setError(err?.response?.data?.error ?? 'Ошибка запроса')
          } finally {
            setLoading(false)
          }
        }}
      >
        <div style={{ marginBottom: 12 }}>
          <label>Эл. почта</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label>Пароль</label>
          <input
            type='password'
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error ? (
          <div className='error' style={{ marginBottom: 10 }}>
            {error}
          </div>
        ) : null}
        <button className='btn primary' disabled={loading} type='submit'>
          {loading ? 'Пожалуйста, подождите...' : submitLabel}
        </button>
      </form>
      {footer ? <div style={{ marginTop: 12 }}>{footer}</div> : null}
    </div>
  )
}
