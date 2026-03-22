import { Link, useNavigate } from 'react-router-dom'
import { AuthForm } from '../components/AuthForm'
import { register } from '../api/auth'
export function RegisterPage() {
  const navigate = useNavigate()
  return (
    <AuthForm
      title='Регистрация'
      submitLabel='Создать аккаунт'
      onSubmit={async (email, password) => {
        await register(email, password)
        navigate('/login')
      }}
      footer={
        <div className='muted'>
          Уже есть аккаунт? <Link to='/login'>Войти</Link>
        </div>
      }
    />
  )
}
