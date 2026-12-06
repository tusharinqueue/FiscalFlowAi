import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../shared/hooks/useAuth'
import SpatialBackdrop from '../../components/ui/spatial-backdrop'
import LoginModal1 from '../components/LoginModal1'
import '../styles/theme1.css'

export default function LoginPage1() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true })
    }
  }, [user, navigate])

  function handleLogin(userData) {
    login(userData)
  }

  if (user) return null

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <SpatialBackdrop />
      <LoginModal1 onLogin={handleLogin} />
    </div>
  )
}
