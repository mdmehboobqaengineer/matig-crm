
import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type Campaign = {
  id: string
  name: string
  channel: string
  audience: string
  startDate: string
  endDate: string
  status: string
  notes: string
}

const statuses = ['Draft', 'Scheduled', 'Active', 'Completed']
const channels = ['Email', 'LinkedIn', 'Other']

const emptyForm = {
  name: '',
  channel: 'Email',
  audience: '',
  startDate: '',
  endDate: '',
  status: 'Draft',
  notes: '',
}

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [userId, setUserId] = useState<string | null>(null)

  const [form, setForm] = useState(emptyForm)

  useEffect(() => {
    const loadCampaigns = async () => {
      setLoading(true)
      setError('')

      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()

      if (sessionError || !sessionData.session) {
        setError('Please sign in to access your campaigns.')
        setLoading(false)
        return
      }

      setUserId(sessionData.session.user.id)

      const { data, error: fetchError } = await supabase
        .from('campaigns')
        .select('*')
        .order('created_at', { ascending: false })

      if (fetchError) {
        setError(fetchError.message)
      } else {
        setCampaigns(
          (data || []).map((item) => ({
            id: item.id,
            name: item.name,
            channel: item.channel,
            audience: item.audience || '',
            startDate: item.start_date || '',
            endDate: item.end_date || '',
            status: item.status,
            notes: item.notes || '',
          }))
        )
      }

      setLoading(false)
    }

    void loadCampaigns()
  }, [])

  const addCampaign = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!userId) {
      setError('Please sign in before creating a campaign.')
      return
    }

    if (
      form.startDate &&
      form.endDate &&
      form.endDate < form.startDate
    ) {
      setError('End date cannot be earlier than start date.')
      return
    }

    setSaving(true)
    setError('')

    const { data, error: insertError } = await supabase
      .from('campaigns')
      .insert({
        name: form.name.trim(),
        channel: form.channel,
        audience: form.audience.trim(),
        start_date: form.startDate || null,
        end_date: form.endDate || null,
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

    const newCampaign: Campaign = {
      id: data.id,
      name: data.name,
      channel: data.channel,
      audience: data.audience || '',
      startDate: data.start_date || '',
      endDate: data.end_date || '',
      status: data.status,
      notes: data.notes || '',
    }

    setCampaigns((current) => [newCampaign, ...current])
    setForm(emptyForm)
    setShowForm(false)
    setSaving(false)
  }

  const updateStatus = async (id: string, newStatus: string) => {
    setError('')

    const { error: updateError } = await supabase
      .from('campaigns')
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setCampaigns((current) =>
      current.map((item) =>
        item.id === id ? { ...item, status: newStatus } : item
      )
    )
  }

  const filteredCampaigns = campaigns.filter((campaign) => {
    const matchesSearch =
      `${campaign.name} ${campaign.channel} ${campaign.audience}`
        .toLowerCase()
        .includes(search.toLowerCase())

    return matchesSearch &&
      (filter === 'All' || campaign.status === filter)
  })

  const count = (status: string) =>
    campaigns.filter((campaign) => campaign.status === status).length

  return (
    <section className="campaigns-page">
      <div className="campaigns-header">
        <div>
          <h1>Campaigns</h1>
          <p>Plan and manage your outreach campaigns.</p>
        </div>

        <button
          className="campaign-add-btn"
          onClick={() => setShowForm(!showForm)}
          disabled={!userId}
        >
          {showForm ? 'Cancel' : '+ New Campaign'}
        </button>
      </div>

      <div className="campaign-stats">
        <div className="campaign-stat-card">
          <span>Total Campaigns</span>
          <strong>{campaigns.length}</strong>
        </div>
        <div className="campaign-stat-card">
          <span>Draft</span>
          <strong>{count('Draft')}</strong>
        </div>
        <div className="campaign-stat-card">
          <span>Active</span>
          <strong>{count('Active')}</strong>
        </div>
        <div className="campaign-stat-card">
          <span>Completed</span>
          <strong>{count('Completed')}</strong>
        </div>
      </div>

      {error && (
        <p className="campaign-error" role="alert">
          {error}
        </p>
      )}

      {showForm && (
        <form className="campaign-form" onSubmit={addCampaign}>
          <h2>Create Campaign</h2>

          <div className="campaign-form-grid">
            <label>
              Campaign Name *
              <input
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Enter campaign name"
              />
            </label>

            <label>
              Channel
              <select
                value={form.channel}
                onChange={(e) =>
                  setForm({ ...form, channel: e.target.value })
                }
              >
                {channels.map((channel) => (
                  <option key={channel}>{channel}</option>
                ))}
              </select>
            </label>

            <label>
              Target Audience
              <input
                value={form.audience}
                onChange={(e) =>
                  setForm({ ...form, audience: e.target.value })
                }
                placeholder="e.g. Shopify store owners"
              />
            </label>

            <label>
              Status
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value })
                }
              >
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>

            <label>
              Start Date
              <input
                type="date"
                value={form.startDate}
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
              />
            </label>

            <label>
              End Date
              <input
                type="date"
                value={form.endDate}
                min={form.startDate || undefined}
                onChange={(e) =>
                  setForm({ ...form, endDate: e.target.value })
                }
              />
            </label>

            <label className="campaign-notes-field">
              Notes
              <textarea
                value={form.notes}
                onChange={(e) =>
                  setForm({ ...form, notes: e.target.value })
                }
                placeholder="Campaign details or objectives..."
                rows={3}
              />
            </label>
          </div>

          <button
            type="submit"
            className="campaign-add-btn"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Campaign'}
          </button>
        </form>
      )}

      <div className="campaign-toolbar">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search campaigns..."
        />

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          {statuses.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="campaign-empty">
          <p>Loading campaigns...</p>
        </div>
      ) : (
        <div className="campaign-list">
          {filteredCampaigns.length > 0 ? (
            filteredCampaigns.map((campaign) => (
              <article className="campaign-card" key={campaign.id}>
                <div className="campaign-card-top">
                  <div>
                    <h3>{campaign.name}</h3>
                    <span className="campaign-channel">
                      {campaign.channel}
                    </span>
                  </div>

                  <select
                    className={`campaign-status status-${campaign.status.toLowerCase()}`}
                    value={campaign.status}
                    aria-label={`Change status for ${campaign.name}`}
                    onChange={(e) =>
                      void updateStatus(campaign.id, e.target.value)
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <p className="campaign-audience">
                  Audience: {campaign.audience || 'Not specified'}
                </p>

                <div className="campaign-dates">
                  <span>Start: {campaign.startDate || 'Not set'}</span>
                  <span>End: {campaign.endDate || 'Not set'}</span>
                </div>

                {campaign.notes && (
                  <p className="campaign-notes">{campaign.notes}</p>
                )}
              </article>
            ))
          ) : (
            <div className="campaign-empty">
              <h3>
                {campaigns.length ? 'No campaigns found' : 'No campaigns yet'}
              </h3>
              <p>
                {campaigns.length
                  ? 'Try changing your search or status filter.'
                  : 'Create your first campaign to start organizing outreach.'}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
