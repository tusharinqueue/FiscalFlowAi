// Navbar1.jsx – Spatial Top Pill Bar, Left Side Dock & Mobile Bottom Dock
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  CreditCard,
  Image,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Search,
  Target,
  User,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../../shared/hooks/useAuth'
import FiscalFlowLogo from '../../components/ui/fiscalflow-logo'
import WallpaperModal from '../../components/ui/WallpaperModal'
import ThemeToggle1 from './ThemeToggle1'
import '../styles/navbar1.css'

const NAV_LINKS = [
  {
    to: '/dashboard',
    id: 'm1-nav-dashboard',
    label: 'Dashboard',
    description: 'Balance, income, expenses, and category breakdown.',
    prompt: 'View your financial overview.',
    icon: LayoutDashboard,
  },
  {
    to: '/transactions',
    id: 'm1-nav-transactions',
    label: 'Transactions',
    description: 'Add, filter, edit, and export income or expense entries.',
    prompt: 'Search or log transactions.',
    icon: CreditCard,
  },
  {
    to: '/subscriptions',
    id: 'm1-nav-subscriptions',
    label: 'Subscriptions',
    description: 'Track recurring bills, renewals, and smart insights.',
    prompt: 'Check upcoming renewals.',
    icon: RefreshCw,
  },
  {
    to: '/splitwise',
    id: 'm1-nav-splitwise',
    label: 'Split',
    description: 'Split group expenses and calculate settlements.',
    prompt: 'Settle group balances.',
    icon: Users,
  },
  {
    to: '/goals',
    id: 'm1-nav-goals',
    label: 'Goals',
    description: 'Track savings targets, deposits, and projections.',
    prompt: 'Review savings goals.',
    icon: Target,
  },
]

function isRouteActive(pathname, to) {
  if (to === '/goals') return pathname.startsWith('/goals')
  return pathname === to
}

export function SideDock() {
  const { pathname } = useLocation()

  return (
    <nav className="ff-side-dock" aria-label="Workspace navigation">
      {NAV_LINKS.map(item => {
        const Icon = item.icon
        const active = isRouteActive(pathname, item.to)
        return (
          <Link
            key={item.to}
            to={item.to}
            id={item.id}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={`ff-side-dock__item ${active ? 'm1-nav-item--active' : ''}`}
          >
            <Icon size={17} aria-hidden="true" />
            <span className="ff-side-dock__tip" aria-hidden="true">
              {item.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}

export default function Navbar1({ theme, onToggleTheme }) {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [wallpaperOpen, setWallpaperOpen] = useState(false)

  function handleSignOut() {
    logout()
    navigate('/login', { replace: true })
  }

  const initials = user?.name
    ? user.name
        .split(' ')
        .map(n => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U'

  const activeLink =
    NAV_LINKS.find(item => isRouteActive(pathname, item.to)) ||
    (pathname === '/profile'
      ? { label: 'Profile', prompt: 'Manage your account profile.' }
      : NAV_LINKS[0])

  const allTargets = [
    ...NAV_LINKS,
    {
      to: '/profile',
      id: 'm1-nav-profile-search',
      label: 'Profile',
      description: 'Account details, monthly budget, and preferences.',
      icon: User,
    },
  ]

  const filteredTargets = allTargets.filter(item =>
    `${item.label} ${item.description}`.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <>
      <header className="m1-navbar" id="m1-navbar">
        <Link to="/dashboard" className="m1-navbar__logo" id="m1-navbar-logo">
          <FiscalFlowLogo size={36} className="m1-navbar__logo-svg" />
          <span className="m1-navbar__logo-brand">
            <strong className="m1-navbar__logo-text">FISCALFLOW AI</strong>
            <small className="m1-navbar__logo-sub">Workspace</small>
          </span>
        </Link>

        <button
          type="button"
          className="ff-top-ask"
          aria-label="Quick navigate"
          onClick={() => {
            setQuery('')
            setSearchOpen(true)
          }}
        >
          <span className="ff-top-orb" aria-hidden="true" />
          <span className="ff-top-prompt">{activeLink.prompt}</span>
          <Search size={15} className="ff-top-ask__icon" aria-hidden="true" />
        </button>

        <div className="m1-navbar__right">
          <ThemeToggle1 theme={theme} onToggle={onToggleTheme} />

          <Link
            to="/profile"
            className={`m1-profile-circle-btn ${pathname === '/profile' ? 'm1-profile-circle-btn--active' : ''}`}
            id="m1-nav-profile-circle"
            title={user?.name ? `${user.name} (View Profile)` : 'User Profile'}
            aria-label="User Profile"
          >
            <span className="m1-profile-circle-btn__icon" aria-hidden="true">
              <User size={18} />
            </span>
            {user?.name && (
              <span className="m1-profile-circle-btn__initials">{initials}</span>
            )}
          </Link>

          <button
            type="button"
            className="m1-profile-circle-btn"
            id="m1-nav-wallpaper"
            title="Customize Wallpaper"
            aria-label="Customize Wallpaper"
            onClick={() => setWallpaperOpen(true)}
          >
            <span className="m1-profile-circle-btn__icon" aria-hidden="true">
              <Image size={17} />
            </span>
          </button>

          <button
            type="button"
            className="m1-profile-circle-btn"
            id="m1-nav-signout"
            title="Sign Out"
            aria-label="Sign Out"
            onClick={handleSignOut}
          >
            <span className="m1-profile-circle-btn__icon" aria-hidden="true">
              <LogOut size={17} />
            </span>
          </button>
        </div>
      </header>

      <WallpaperModal
        isOpen={wallpaperOpen}
        onClose={() => setWallpaperOpen(false)}
      />

      <nav className="m1-bottom-nav" id="m1-bottom-nav" aria-label="Mobile bottom navigation">
        {NAV_LINKS.map(item => {
          const Icon = item.icon
          const active = isRouteActive(pathname, item.to)
          return (
            <Link
              key={item.to}
              to={item.to}
              id={`${item.id}-mobile`}
              className={`m1-bottom-nav__item ${active ? 'm1-nav-item--active' : ''}`}
            >
              <span className="m1-bottom-nav__icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <span className="m1-bottom-nav__label">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {searchOpen && (
        <div
          className="ff-quick-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Search FiscalFlow AI"
          onClick={e => {
            if (e.target === e.currentTarget) setSearchOpen(false)
          }}
        >
          <div className="ff-quick-modal">
            <div className="ff-quick-head">
              <div className="ff-quick-brand">
                <FiscalFlowLogo size={26} />
                <h2>Search FiscalFlow AI</h2>
              </div>
              <button
                type="button"
                className="ff-quick-close"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <label className="ff-quick-input">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                autoFocus
                placeholder="Jump to a page..."
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
            </label>
            <div className="ff-quick-list">
              {filteredTargets.map(item => {
                const Icon = item.icon
                return (
                  <button
                    key={item.to}
                    type="button"
                    className="ff-quick-item"
                    onClick={() => {
                      setSearchOpen(false)
                      navigate(item.to)
                    }}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <div>
                      <strong>{item.label}</strong>
                      <small>{item.description}</small>
                    </div>
                    <ChevronRight size={15} aria-hidden="true" />
                  </button>
                )
              })}
              {filteredTargets.length === 0 && (
                <p className="ff-quick-empty">No matching pages.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
