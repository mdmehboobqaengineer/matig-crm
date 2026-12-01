
import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type Lead = {
  id: string
  company: string
  contact: string
  email: string
  phone: string
  website: string
  linkedin: string
  source: string
  status: string
}

const initialForm = {
  company: '',
  contact: '',
  email: '',
  phone: '',
  website: '',
  linkedin: '',
  source: '',
  status: 'New',
}

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(initialForm)
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadLeads = async () => {
      setLoading(true)
      setError('')

      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()

      if (!active) return

      if (sessionError || !sessionData.session) {
        setUserId(null)
        setLeads([])
        setError('Please sign in to access your CRM leads.')
        setLoading(false)
        return
      }

      setUserId(sessionData.session.user.id)

      const { data, error: queryError } = await supabase
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false })

      if (!active) return

      if (queryError) {
        setError(queryError.message)
      } else {
        setLeads((data || []) as Lead[])
      }

      setLoading(false)
    }

    void loadLeads()

    return () => {
      active = false
    }
  }, [])

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch = [
      lead.company,
      lead.contact,
      lead.email,
    ].some((value) =>
      (value || '').toLowerCase().includes(search.toLowerCase())
    )

    const matchesFilter = filter === 'All' || lead.status === filter

    return matchesSearch && matchesFilter
  })

  const addLead = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!userId) {
      setError('Please sign in before adding a lead.')
      return
    }

    setSaving(true)
    setError('')

    const { data, error: insertError } = await supabase
      .from('leads')
      .insert({
        ...form,
        created_by: userId,
      })
      .select()
      .single()

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    setLeads((current) => [data as Lead, ...current])
    setForm(initialForm)
    setShowForm(false)
    setSaving(false)
  }

  const updateLeadStatus = async (id: string, status: string) => {
    setError('')

    const { error: updateError } = await supabase
      .from('leads')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setLeads((current) =>
      current.map((lead) =>
        lead.id === id ? { ...lead, status } : lead
      )
    )
  }

  return (
    <div className="leads-page">
      <div className="leads-header">
        <div>
          <p className="eyebrow">MATIG TECHNOLOGIX</p>
          <h1>Lead Management</h1>
          <p className="page-description">
            Manage prospects, companies and business relationships.
          </p>
        </div>

        <button
          className="primary-action"
          onClick={() => setShowForm(!showForm)}
          disabled={!userId}
          title={!userId ? 'Sign in to add leads' : ''}
        >
          {showForm ? 'Cancel' : '+ Add New Lead'}
        </button>
      </div>

      {error && (
        <div className="leads-error" role="alert">
          {error}
        </div>
      )}

      <div className="leads-stats">
        <article className="leads-stat-card">
          <span>Total Leads</span>
          <strong>{leads.length}</strong>
        </article>
        <article className="leads-stat-card">
          <span>New Leads</span>
          <strong>{leads.filter((lead) => lead.status === 'New').length}</strong>
        </article>
        <article className="leads-stat-card">
          <span>Qualified</span>
          <strong>{leads.filter((lead) => lead.status === 'Qualified').length}</strong>
        </article>
        <article className="leads-stat-card">
          <span>Converted</span>
          <strong>{leads.filter((lead) => lead.status === 'Converted').length}</strong>
        </article>
      </div>

      {showForm && (
        <form className="dashboard-panel leads-form" onSubmit={addLead}>
          <div className="panel-heading">
            <div>
              <h2>Add New Lead</h2>
              <p>Enter the prospect's business and contact details.</p>
            </div>
          </div>

          <div className="leads-form-grid">
            <label>
              Company Name *
              <input required value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="Company name" />
            </label>

            <label>
              Contact Person *
              <input required value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                placeholder="Full name" />
            </label>

            <label>
              Email Address
              <input type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@company.com" />
            </label>

            <label>
              Phone Number
              <input value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 000 000 0000" />
            </label>

            <label>
              Company Website
              <input type="url" value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://example.com" />
            </label>

            <label>
              LinkedIn Profile
              <input type="url" value={form.linkedin}
                onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                placeholder="https://linkedin.com/in/..." />
            </label>

            <label>
              Lead Source
              <input value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                placeholder="LinkedIn, Website, Referral..." />
            </label>

            <label>
              Lead Status
              <select value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option>New</option>
                <option>Contacted</option>
                <option>Qualified</option>
                <option>Converted</option>
                <option>Lost</option>
              </select>
            </label>
          </div>

          <div className="leads-form-actions">
            <button type="button" className="text-action"
              onClick={() => setShowForm(false)}>
              Cancel
            </button>
            <button type="submit" className="primary-action" disabled={saving}>
              {saving ? 'Saving...' : 'Save Lead'}
            </button>
          </div>
        </form>
      )}

      <section className="dashboard-panel leads-table-panel">
        <div className="panel-heading leads-table-heading">
          <div>
            <h2>All Leads</h2>
            <p>View and manage your business prospects.</p>
          </div>
          <span className="leads-count">{filteredLeads.length} records</span>
        </div>

        <div className="leads-toolbar">
          <input className="leads-search" value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, contact or email..." />

          <select className="leads-filter" value={filter}
            onChange={(e) => setFilter(e.target.value)}>
            <option>All</option>
            <option>New</option>
            <option>Contacted</option>
            <option>Qualified</option>
            <option>Converted</option>
            <option>Lost</option>
          </select>
        </div>

        {loading ? (
          <div className="leads-empty">
            <h3>Loading leads...</h3>
          </div>
        ) : filteredLeads.length > 0 ? (
          <div className="leads-table-wrap">
            <table className="leads-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Contact</th>
                  <th>Email</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Links</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td>{lead.company}</td>
                    <td>{lead.contact}</td>
                    <td>{lead.email || '—'}</td>
                    <td>{lead.source || '—'}</td>
                    <td>
                      <select
                        className={`lead-status status-${lead.status.toLowerCase()}`}
                        value={lead.status}
                        onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                      >
                        <option>New</option>
                        <option>Contacted</option>
                        <option>Qualified</option>
                        <option>Converted</option>
                        <option>Lost</option>
                      </select>
                    </td>
                    <td>
                      <div className="lead-links">
                        {lead.website && (
                          <a href={lead.website} target="_blank" rel="noreferrer">
                            Website
                          </a>
                        )}
                        {lead.linkedin && (
                          <a href={lead.linkedin} target="_blank" rel="noreferrer">
                            LinkedIn
                          </a>
                        )}
                        {!lead.website && !lead.linkedin && '—'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="leads-empty">
            <div className="empty-icon">◎</div>
            <h3>
              {search || filter !== 'All' ? 'No matching leads' : 'No leads yet'}
            </h3>
            <p>
              {search || filter !== 'All'
                ? 'Try changing your search or status filter.'
                : 'Your Supabase leads will appear here after you sign in.'}
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
