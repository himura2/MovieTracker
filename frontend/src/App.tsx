import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RequireAuth } from './components/RequireAuth'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { SearchPage } from './pages/SearchPage'
import { LibraryPage } from './pages/LibraryPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { RecommendationsPage } from './pages/RecommendationsPage'
import { MovieDetailPage } from './pages/MovieDetailPage'
import { PersonDetailPage } from './pages/PersonDetailPage'
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path='/' element={<Navigate to='/search/movies' replace />} />
        <Route path='/login' element={<LoginPage />} />
        <Route path='/register' element={<RegisterPage />} />
        <Route
          path='/search/:type'
          element={
            <RequireAuth>
              <SearchPage />
            </RequireAuth>
          }
        />
        <Route
          path='/movie/:id'
          element={
            <RequireAuth>
              <MovieDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path='/series/:id'
          element={
            <RequireAuth>
              <MovieDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path='/person/:id'
          element={
            <RequireAuth>
              <PersonDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path='/library'
          element={
            <RequireAuth>
              <LibraryPage />
            </RequireAuth>
          }
        />
        <Route
          path='/analytics'
          element={
            <RequireAuth>
              <AnalyticsPage />
            </RequireAuth>
          }
        />
        <Route
          path='/recommendations'
          element={
            <RequireAuth>
              <RecommendationsPage />
            </RequireAuth>
          }
        />
        <Route path='*' element={<Navigate to='/search/movies' replace />} />
      </Route>
    </Routes>
  )
}
