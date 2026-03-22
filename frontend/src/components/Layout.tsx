import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../state/AuthContext'
export function Layout() {
  const { isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <>
      <div className='topbar'>
        <div className='topbar-inner'>
          <div className='brand'>Movie Tracker</div>
          <div className='nav row' style={{ gap: 6 }}>
            <NavLink
              to='/search/movies'
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Фильмы
            </NavLink>
            <NavLink
              to='/search/tv'
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Сериалы
            </NavLink>
            <NavLink
              to='/search/people'
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Люди
            </NavLink>
            <NavLink
              to='/library'
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Моя библиотека
            </NavLink>
            <NavLink
              to='/analytics'
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Аналитика
            </NavLink>
            <NavLink
              to='/recommendations'
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              Рекомендации
            </NavLink>
          </div>
          <div className='spacer' />
          {isAuthenticated ? (
            <button
              className='btn danger'
              onClick={() => {
                logout()
                navigate('/login')
              }}
            >
              Выйти
            </button>
          ) : (
            <div className='row'>
              <NavLink
                to='/login'
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                Войти
              </NavLink>
              <NavLink
                to='/register'
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                Регистрация
              </NavLink>
            </div>
          )}
        </div>
      </div>
      <div className='container'>
        <Outlet />
      </div>
    </>
  )
}
