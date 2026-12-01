
import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type FollowUp = {
  id: string
  company: string
  contact: string
  title: string
  date: string
  time: string
  priority: string
  status: string
  notes: string
}

const emptyForm = {
  company: '',
  contact: '',
  title: '',
  date: '',
  time: '',
  priority: 'Medium',
  status: 'Pending',
  notes: '',
}

export default function FollowUps() {
  const [followUps, setFollowUps] = useState<FollowUp[]>([])
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [userId, setUserId] = useState<string | null>(null)

  const [form, setForm] = useState(emptyForm)

  useEffect(() => {
    const loadFollowUps = async () => {
      setLoading(true)
      setError('')

      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()

      if (sessionError || !sessionData.session) {
        setError('Please sign in to access your follow-ups.')
        setLoading(false)
        return
      }

      setUserId(sessionData.session.user.id)

      const { data, error: fetchError } = await supabase
        .from('follow_ups')
        .select('*')
        .order('due_date', { ascending: true })

      if (fetchError) {
        setError(fetchError.message)
      } else {
        setFollowUps(
          (data || []).map((item) => ({
            id: item.id,
            company: item.company,
            contact: item.contact || '',
            title: item.title,
            date: item.due_date,
            time: item.due_time || '',
            priority: item.priority,
            status: item.status,
            notes: item.notes || '',
          }))
        )
      }

      setLoading(false)
    }

    void loadFollowUps()
  }, [])

  const addFollowUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!userId) {
      setError('Please sign in before adding a follow-up.')
      return
    }

    setSaving(true)
    setError('')

    const { data, error: insertError } = await supabase
      .from('follow_ups')
      .insert({
        company: form.company.trim(),
        contact: form.contact.trim(),
        title: form.title.trim(),
        due_date: form.date,
        due_time: form.time || null,
        priority: form.priority,
        status: form.status,
        notes: form.notes.trim(),
        created_by: userId,
      })
      .select()
      .single()

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    const newFollowUp: FollowUp = {
      id: data.id,
      company: data.company,
      contact: data.contact || '',
      title: data.title,
      date: data.due_date,
      time: data.due_time || '',
      priority: data.priority,
      status: data.status,
      notes: data.notes || '',
    }

    setFollowUps((current) =>
      [...current, newFollowUp].sort((a, b) =>
        a.date.localeCompare(b.date)
      )
    )

    setForm(emptyForm)
    setShowForm(false)
    setSaving(false)
  }

  const updateStatus = async (id: string) => {
    const item = followUps.find((followUp) => followUp.id === id)
    if (!item) return

    const newStatus =
      item.status === 'Completed' ? 'Pending' : 'Completed'

    setError('')

    const { error: updateError } = await supabase
      .from('follow_ups')
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setFollowUps((current) =>
      current.map((followUp) =>
        followUp.id === id
          ? { ...followUp, status: newStatus }
          : followUp
      )
    )
  }

  const filteredFollowUps = followUps.filter((item) => {
    const matchesSearch = `${item.company} ${item.contact} ${item.title}`
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesFilter = filter === 'All' || item.status === filter

    return matchesSearch && matchesFilter
  })

  const pending = followUps.filter((item) => item.status === 'Pending')
  const completed = followUps.filter((item) => item.status === 'Completed')

  const today = new Date().toLocaleDateString('en-CA')
  const overdue = pending.filter((item) => item.date && item.date < today)

  return (
    <div className="followups-page">
      <div className="followups-header">
        <div>
          <p className="eyebrow">MATIG TECHNOLOGIX</p>
          <h1>Follow-up Management</h1>
          <p className="page-description">
            Manage client communication, reminders and next actions.
          </p>
        </div>

        <button
          className="primary-action"
          onClick={() => setShowForm(!showForm)}
          disabled={!userId}
        >
          {showForm ? 'Cancel' : '+ Add Follow-up'}
        </button>
      </div>

      <div className="followups-stats">
        <article className="followup-stat-card">
          <span>Total Follow-ups</span>
          <strong>{followUps.length}</strong>
        </article>

        <article className="followup-stat-card">
          <span>Pending</span>
          <strong>{pending.length}</strong>
        </article>

        <article className="followup-stat-card">
          <span>Overdue</span>
          <strong>{overdue.length}</strong>
        </article>

        <article className="followup-stat-card">
          <span>Completed</span>
          <strong>{completed.length}</strong>
        </article>
      </div>

      {error && (
        <p className="followup-error" role="alert">
          {error}
        </p>
      )}

      {showForm && (
        <form
          className="dashboard-panel followup-form"
          onSubmit={addFollowUp}
        >
          <div className="panel-heading">
            <div>
              <h2>Schedule Follow-up</h2>
              <p>Create a reminder for your next client interaction.</p>
            </div>
          </div>

          <div className="followup-form-grid">
            <label>
              Company Name *
              <input
                required
                value={form.company}
                onChange={(e) =>
                  setForm({ ...form, company: e.target.value })
                }
                placeholder="Company name"
              />
            </label>

            <label>
              Contact Person
              <input
                value={form.contact}
                onChange={(e) =>
                  setForm({ ...form, contact: e.target.value })
                }
                placeholder="Contact name"
              />
            </label>

            <label>
              Follow-up Subject *
              <input
                required
                value={form.title}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="e.g. Discuss service proposal"
              />
            </label>

            <label>
              Follow-up Date *
              <input
                required
                type="date"
                value={form.date}
                onChange={(e) =>
                  setForm({ ...form, date: e.target.value })
                }
              />
            </label>

            <label>
              Follow-up Time
              <input
                type="time"
                value={form.time}
                onChange={(e) =>
                  setForm({ ...form, time: e.target.value })
                }
              />
            </label>

            <label>
              Priority
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value })
                }
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>

            <label>
              Status
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value })
                }
              >
                <option>Pending</option>
                <option>Completed</option>
              </select>
            </label>

            <label className="followup-notes-field">
              Notes
              <textarea
                value={form.notes}
                onChange={(e) =>
                  setForm({ ...form, notes: e.target.value })
                }
                placeholder="Add details about this follow-up..."
                rows={3}
              />
            </label>
          </div>

          <div className="followup-form-actions">
            <button
              type="button"
              className="text-action"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="primary-action"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Follow-up'}
            </button>
          </div>
        </form>
      )}

      <section className="dashboard-panel followup-list-panel">
        <div className="panel-heading">
          <div>
            <h2>All Follow-ups</h2>
            <p>Review and manage your scheduled activities.</p>
          </div>
          <span className="followup-count">
            {filteredFollowUps.length} records
          </span>
        </div>

        <div className="followup-toolbar">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, contact or subject..."
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option>All</option>
            <option>Pending</option>
            <option>Completed</option>
          </select>
        </div>

        {loading ? (
          <div className="followups-empty">
            <p>Loading follow-ups...</p>
          </div>
        ) : filteredFollowUps.length > 0 ? (
          <div className="followup-list">
            {filteredFollowUps.map((item) => (
              <article className="followup-item" key={item.id}>
                <div className="followup-item-main">
                  <div className="followup-item-top">
                    <h3>{item.title}</h3>
                    <span
                      className={`followup-priority priority-${item.priority.toLowerCase()}`}
                    >
                      {item.priority}
                    </span>
                  </div>

                  <p className="followup-company">
                    {item.company}
                    {item.contact ? ` · ${item.contact}` : ''}
                  </p>

                  <div className="followup-meta">
                    <span>◷ {item.date}</span>
                    {item.time && <span>{item.time}</span>}
                  </div>

                  {item.notes && (
                    <p className="followup-notes">{item.notes}</p>
                  )}
                </div>

                <div className="followup-item-actions">
                  <span
                    className={`followup-status ${
                      item.status === 'Completed' ? 'completed' : 'pending'
                    }`}
                  >
                    {item.status}
                  </span>

                  <button
                    className="text-action"
                    onClick={() => void updateStatus(item.id)}
                  >
                    {item.status === 'Completed' ? 'Reopen' : 'Mark Complete'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="followups-empty">
            <div className="empty-icon">◷</div>
            <h3>
              {search || filter !== 'All'
                ? 'No matching follow-ups'
                : 'No follow-ups scheduled'}
            </h3>
            <p>
              {search || filter !== 'All'
                ? 'Try changing your search or filter.'
                : 'Create your first reminder to stay on top of client communication.'}
            </p>

            {!search && filter === 'All' && (
              <button
                className="primary-action"
                onClick={() => setShowForm(true)}
              >
                + Schedule Follow-up
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
