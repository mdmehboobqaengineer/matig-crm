import { useState } from 'react'

const navigation = [
  { label: 'Dashboard', icon: '▦' },
  { label: 'Leads', icon: '◎' },
  { label: 'Pipeline', icon: '⇢' },
  { label: 'Follow-ups', icon: '◷' },
  { label: 'Campaigns', icon: '✉' },
  { label: 'Analytics', icon: '▥' },
]

const logoUrl =
  'https://res.cloudinary.com/folpmq9g/image/upload/v1796135045/MATIG_CRM_Modern_Brand_Logo.png'

export default function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(false)

  return (
    <div className={`app-shell ${darkMode ? 'dark' : ''}`}>
      {menuOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <img className="brand-logo" src={logoUrl} alt="MATIG CRM" />
          <button
            className="close-menu"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            ×
          </button>
        </div>

        <div className="nav-caption">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${activePage === item.label ? 'active' : ''}`}
              onClick={() => {
                setActivePage(item.label)
                setMenuOpen(false)
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="company-mark">MATIG TECHNOLOGIX</div>
          <span>CRM Workspace</span>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="header-left">
            <button
              className="menu-button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
            >
              ☰
            </button>

            <div className="breadcrumb">
              <span>Workspace</span>
              <span className="breadcrumb-divider">/</span>
              <strong>{activePage}</strong>
            </div>
          </div>

          <button
            className="theme-button"
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle color theme"
            title="Toggle light and dark mode"
          >
            {darkMode ? '☀' : '☾'}
          </button>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">MATIG TECHNOLOGIX</p>
              <h1>{activePage}</h1>
              <p className="page-description">
                Your workspace is ready.
              </p>
            </div>
          </div>

          <div className="empty-workspace">
            <div className="empty-icon">✦</div>
            <h2>{activePage} workspace</h2>
            <p>
              This area is ready for your approved content and features.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
