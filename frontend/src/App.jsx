import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useSession } from './hooks/useSession'
import Layout from './components/Layout'
import Onboarding from './pages/Onboarding'
import MoodCheckin from './pages/MoodCheckin'
import Journal from './pages/Journal'
import Dashboard from './pages/Dashboard'
import Focus from './pages/Focus'

export default function App() {
  const { isOnboarded, user, sessionId, saveUser } = useSession()

  if (!isOnboarded) {
    return <Onboarding sessionId={sessionId} onComplete={saveUser} />
  }

  return (
    <BrowserRouter>
      <Layout user={user}>
        <Routes>
          <Route path="/" element={<Navigate to="/mood" replace />} />
          <Route path="/mood" element={<MoodCheckin user={user} />} />
          <Route path="/journal" element={<Journal user={user} />} />
          <Route path="/focus" element={<Focus user={user} />} />
          <Route path="/dashboard" element={<Dashboard user={user} />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
