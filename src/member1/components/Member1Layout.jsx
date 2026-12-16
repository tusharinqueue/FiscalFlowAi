// Member1Layout.jsx – Spatial Glassmorphism Shell (Top Bar + Left Side Dock + Glass Stage)
import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../../shared/hooks/useAuth'
import { useTheme1 } from '../hooks/useTheme1'
import SpatialBackdrop from '../../components/ui/spatial-backdrop'
import Navbar1, { SideDock } from './Navbar1'
import '../styles/theme1.css'
import '../styles/transactions1.css'

export default function Member1Layout() {
  const { user } = useAuth()
  const [theme, toggleTheme] = useTheme1()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return (
    <>
      <SpatialBackdrop />
      <div className="ff-spatial-shell">
        <Navbar1 theme={theme} onToggleTheme={toggleTheme} />
        <div className="ff-spatial-stage-wrap">
          <SideDock />
          <main className="ff-spatial-stage">
            <div className="ff-spatial-stage-scroll">
              <div className="m1-page-wrapper">
                <Outlet />
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  )
}
