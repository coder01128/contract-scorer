const icon = (children) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

const navItems = [
  {
    id: 'dashboard', label: 'Dashboard',
    icon: icon(<><rect x="2" y="2" width="5" height="5" rx="1" /><rect x="9" y="2" width="5" height="5" rx="1" /><rect x="2" y="9" width="5" height="5" rx="1" /><rect x="9" y="9" width="5" height="5" rx="1" /></>),
  },
  {
    id: 'contracts', label: 'Contracts',
    icon: icon(<><path d="M9.5 1.5H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5z" /><path d="M9.5 1.5V5H13" /></>),
  },
  {
    id: 'analytics', label: 'Analytics',
    icon: icon(<path d="M3 13V9M8 13V3M13 13V6" />),
  },
  {
    id: 'vendors', label: 'Vendors',
    icon: icon(<><circle cx="6" cy="5.5" r="2.5" /><path d="M1.5 14c.5-2.5 2.3-4 4.5-4s4 1.5 4.5 4M11 3a2.5 2.5 0 0 1 0 5M12.5 10c1.2.5 1.8 2 2 4" /></>),
  },
  {
    id: 'reports', label: 'Reports',
    icon: icon(<><rect x="3" y="2" width="10" height="12" rx="1" /><path d="M6 6h4M6 9h4M6 12h2" /></>),
  },
  {
    id: 'settings', label: 'Settings',
    icon: icon(<><circle cx="8" cy="8" r="2.2" /><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" /></>),
  },
]

function initials(text) {
  if (!text) return '?'
  const words = text.split(/[\s@._-]+/).filter(Boolean)
  return (words.length >= 2 ? words[0][0] + words[1][0] : text.slice(0, 2)).toUpperCase()
}

export default function Sidebar({ currentPage, onNavigate, dealershipName, userEmail, onSearch, onSignOut, mobileMenuOpen, onCloseMobileMenu }) {
  return (
    <>
      {mobileMenuOpen && <div className="sidebar-backdrop" onClick={onCloseMobileMenu} />}
      <aside className={`sidebar${mobileMenuOpen ? ' sidebar--open' : ''}`}>
        <div className="sidebar-brand">
          <b>Contract Scorer</b>
          <span>{dealershipName || 'Loading…'}</span>
        </div>

        <button className="sidebar-search" onClick={onSearch}>
          {icon(<><circle cx="7" cy="7" r="5" /><path d="M11 11l3 3" /></>)}
          Search contracts
        </button>

        <nav className="sidebar-nav" aria-label="Main">
          {navItems.map(item => (
            <button
              key={item.id}
              className={`sidebar-nav-item${currentPage === item.id ? ' active' : ''}`}
              aria-current={currentPage === item.id ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="sidebar-user-mono" aria-hidden="true">{initials(dealershipName || userEmail)}</div>
          <div className="sidebar-user-info">
            <b title={userEmail}>{userEmail}</b>
            <button className="link" onClick={onSignOut}>Sign out</button>
          </div>
        </div>
      </aside>
    </>
  )
}
