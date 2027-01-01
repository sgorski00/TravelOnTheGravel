import { Navigate, Route, Routes } from 'react-router-dom'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { AppLayout } from './layout/AppLayout'
import { ProtectedRoute } from './auth/ProtectedRoute'

export default function App() {
  return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
        >
          <Route path="/" element={<DashboardPage />} />
          <Route path="/users" element={<PlaceholderPage title="Użytkownicy" />} />
          <Route path="/trips" element={<PlaceholderPage title="Podróże" />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
  )
}
