
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'

import Login from './pages/Login'
import Leads from './pages/Leads'
import Pipeline from './pages/Pipeline'
import FollowUps from './pages/FollowUps'
import Campaigns from './pages/Campaigns'
import Analytics from './pages/Analytics'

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

type DashboardFollowUp = {
  id: string
  company: string
  contact: string
  title: string
  due_date: string
  due_time: string | null
  status: string
}

type DashboardLead = {
  id: string
  company: string
  contact: string
  status: string
  created_at: string
}

type PipelineStage = {
  name: string
  count: number
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  // Dashboard always opens first, including after a page refresh.
  const [activePage, setActivePage] = useState('Dashboard')

  const [menuOpen, setMenuOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(false)

  // Dashboard data
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')

  const [dashboardStats, setDashboardStats] = useState({
    totalLeads: 0,
    qualifiedLeads: 0,
    activeOpportunities: 0,
    followUpsDue: 0,
  })

  const [pipelineStages, setPipelineStages] = useState<PipelineStage[]>([])
  const [upcomingFollowUps, setUpcomingFollowUps] = useState<DashboardFollowUp[]>([])
  const [recentLeads, setRecentLeads] = useState<DashboardLead[]>([])

  // Authentication
  useEffect(() => {
    let mounted = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession)
        setAuthLoading(false)
      }
    })

    supabase.auth.getSession().then(({ data, error }) => {
      if (mounted) {
        if (error) {
          setSession(null)
        } else {
          setSession(data.session)
        }
        setAuthLoading(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Load live dashboard data
  useEffect(() => {
    if (!session?.user.id) return

    let mounted = true

    const loadDashboard = async () => {
      setDashboardLoading(true)
      setDashboardError('')

      const now = new Date()
      const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
      ].join('-')

      const [
        totalLeadsResult,
        qualifiedLeadsResult,
        opportunitiesResult,
        followUpsResult,
        recentLeadsResult,
      ] = await Promise.all([
        supabase
          .from('leads')
          .select('*', { count: 'exact', head: true }),

        supabase
          .from('leads')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'Qualified'),

        supabase
          .from('opportunities')
          .select('id, stage'),

        supabase
          .from('follow_ups')
          .select('id, company, contact, title, due_date, due_time, status')
          .neq('status', 'Completed')
          .order('due_date', { ascending: true })
          .limit(20),

        supabase
          .from('leads')
          .select('id, company, contact, status, created_at')
          .order('created_at', { ascending: false })
          .limit(5),
      ])

      if (!mounted) return

      const firstError =
        totalLeadsResult.error ||
        qualifiedLeadsResult.error ||
        opportunitiesResult.error ||
        followUpsResult.error ||
        recentLeadsResult.error

      if (firstError) {
        setDashboardError(firstError.message)
        setDashboardLoading(false)
        return
      }

      const opportunities = opportunitiesResult.data || []
      const followUps = (followUpsResult.data || []) as DashboardFollowUp[]

      const stageCounts = new Map<string, number>()

      opportunities.forEach((item) => {
        stageCounts.set(
          item.stage,
          (stageCounts.get(item.stage) || 0) + 1
        )
      })

      setDashboardStats({
        totalLeads: totalLeadsResult.count || 0,
        qualifiedLeads: qualifiedLeadsResult.count || 0,
        activeOpportunities: opportunities.filter(
          (item) => !['Won', 'Lost'].includes(item.stage)
        ).length,
        followUpsDue: followUps.filter(
          (item) => item.due_date <= today
        ).length,
      })

      setPipelineStages(
        Array.from(stageCounts, ([name, count]) => ({
          name,
          count,
        }))
      )

      setUpcomingFollowUps(followUps.slice(0, 5))
      setRecentLeads(
        (recentLeadsResult.data || []) as DashboardLead[]
      )

      setDashboardLoading(false)
    }

    void loadDashboard()

    return () => {
      mounted = false
    }
  }, [session?.user.id])

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()

    if (error) {
      alert(`Logout failed: ${error.message}`)
    }
  }

  const navigate = (page: string) => {
    setActivePage(page)
    setMenuOpen(false)
  }

  if (authLoading) {
    return (
      <div className="auth-loading">
        <img src={logoUrl} alt="MATIG CRM" />
        <p>Loading your CRM workspace...</p>
      </div>
    )
  }

  if (!session) {
    return (
      <Login
        onLogin={() => {
          void supabase.auth.getSession().then(({ data }) => {
            setSession(data.session)
          })
        }}
      />
    )
  }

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
              className={`nav-item ${
                activePage === item.label ? 'active' : ''
              }`}
              onClick={() => navigate(item.label)}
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

          <div className="topbar-actions">
            <button
              className="theme-button"
              onClick={() => setDarkMode(!darkMode)}
              aria-label="Toggle color theme"
              title="Toggle light and dark mode"
            >
              {darkMode ? '☀' : '☾'}
            </button>

            <button
              className="logout-button"
              onClick={() => void handleLogout()}
              title="Sign out of MATIG CRM"
            >
              ↪ Logout
            </button>
          </div>
        </header>

        <section className="page-content">
          {activePage === 'Dashboard' && (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">MATIG TECHNOLOGIX</p>
                  <h1>Dashboard</h1>
                  <p className="page-description">
                    Your business overview at a glance.
                  </p>
                </div>
              </div>

              <div className="dashboard">
                {dashboardError && (
                  <p className="dashboard-error" role="alert">
                    Dashboard data could not be loaded: {dashboardError}
                  </p>
                )}

                <div className="overview-grid">
                  {[
                    {
                      label: 'Total Leads',
                      icon: '◎',
                      value: dashboardStats.totalLeads,
                    },
                    {
                      label: 'Qualified Leads',
                      icon: '✓',
                      value: dashboardStats.qualifiedLeads,
                    },
                    {
                      label: 'Active Opportunities',
                      icon: '⇢',
                      value: dashboardStats.activeOpportunities,
                    },
                    {
                      label: 'Follow-ups Due',
                      icon: '◷',
                      value: dashboardStats.followUpsDue,
                    },
                  ].map((item) => (
                    <article className="overview-card" key={item.label}>
                      <div className="overview-card-top">
                        <span>{item.label}</span>
                        <span className="overview-icon">{item.icon}</span>
                      </div>

                      <strong className="overview-value">
                        {dashboardLoading ? '...' : item.value}
                      </strong>

                      <p>Live CRM data</p>
                    </article>
                  ))}
                </div>

                <div className="dashboard-grid">
                  <section className="dashboard-panel pipeline-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Pipeline Overview</h2>
                        <p>Track your opportunities by stage</p>
                      </div>

                      <button
                        className="text-action"
                        onClick={() => navigate('Pipeline')}
                      >
                        View Pipeline →
                      </button>
                    </div>

                    <div className="dashboard-data-list">
                      {dashboardLoading ? (
                        <p>Loading pipeline...</p>
                      ) : pipelineStages.length ? (
                        pipelineStages.map((stage) => (
                          <div
                            className="dashboard-data-row"
                            key={stage.name}
                          >
                            <span>{stage.name}</span>
                            <strong>{stage.count}</strong>
                          </div>
                        ))
                      ) : (
                        <p>No opportunities added yet.</p>
                      )}
                    </div>
                  </section>

                  <section className="dashboard-panel followup-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Upcoming Follow-ups</h2>
                        <p>Keep track of your next actions</p>
                      </div>

                      <button
                        className="text-action"
                        onClick={() => navigate('Follow-ups')}
                      >
                        View All →
                      </button>
                    </div>

                    <div className="dashboard-data-list">
                      {dashboardLoading ? (
                        <p>Loading follow-ups...</p>
                      ) : upcomingFollowUps.length ? (
                        upcomingFollowUps.map((item) => (
                          <div
                            className="dashboard-data-row"
                            key={item.id}
                          >
                            <div>
                              <strong>{item.title}</strong>
                              <p>
                                {item.company ||
                                  item.contact ||
                                  'No contact specified'}
                              </p>
                            </div>

                            <span>
                              {item.due_date}
                              {item.due_time
                                ? ` · ${item.due_time}`
                                : ''}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p>No pending follow-ups.</p>
                      )}
                    </div>
                  </section>

                  <section className="dashboard-panel recent-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Recent Leads</h2>
                        <p>Your latest business contacts</p>
                      </div>

                      <button
                        className="text-action"
                        onClick={() => navigate('Leads')}
                      >
                        View All →
                      </button>
                    </div>

                    <div className="dashboard-data-list">
                      {dashboardLoading ? (
                        <p>Loading leads...</p>
                      ) : recentLeads.length ? (
                        recentLeads.map((lead) => (
                          <div
                            className="dashboard-data-row"
                            key={lead.id}
                          >
                            <div>
                              <strong>{lead.company}</strong>
                              <p>{lead.contact}</p>
                            </div>

                            <span>{lead.status}</span>
                          </div>
                        ))
                      ) : (
                        <div className="table-empty">
                          <strong>No leads added yet</strong>
                          <p>Your lead records will appear here.</p>

                          <button
                            className="primary-action"
                            onClick={() => navigate('Leads')}
                          >
                            Go to Lead Management
                          </button>
                        </div>
                      )}
                    </div>
                  </section>
                </div>
              </div>
            </>
          )}

          {activePage === 'Leads' && <Leads />}
          {activePage === 'Pipeline' && <Pipeline />}
          {activePage === 'Follow-ups' && <FollowUps />}
          {activePage === 'Campaigns' && <Campaigns />}
          {activePage === 'Analytics' && <Analytics />}
        </section>
      </main>
    </div>
  )
}
