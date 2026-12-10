// Mobile-only bar: opens the sidebar. Hidden above 900px.
export default function TopBar({ onToggleMobileMenu }) {
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onToggleMobileMenu} aria-label="Open menu">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M3 5.5h14M3 10h14M3 14.5h14" />
        </svg>
      </button>
      <span className="topbar-brand">Contract Scorer</span>
    </header>
  )
}
