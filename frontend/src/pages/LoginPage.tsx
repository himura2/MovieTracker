import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthForm } from '../components/AuthForm'
import { login } from '../api/auth'
import { useAuth } from '../state/AuthContext'
export function LoginPage() {
  const { login: setToken } = useAuth()
  const navigate = useNavigate()
  const location = useLocation() as any
  return (
    <AuthForm
      title='Вход'
      submitLabel='Войти'
      onSubmit={async (email, password) => {
        const res = await login(email, password)
        setToken(res.token)
        navigate(location?.state?.from ?? '/search')
      }}
      footer={
        <div className='muted'>
          Нет аккаунта? <Link to='/register'>Зарегистрироваться</Link>
        </div>
      }
    />
  )
}
