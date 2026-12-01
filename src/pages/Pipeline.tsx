
import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type Opportunity = {
  id: string
  company: string
  contact: string
  value: string
  closingDate: string
  stage: string
}

const stages = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Won', 'Lost']

export default function Pipeline() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [userId, setUserId] = useState<string | null>(null)

  const [form, setForm] = useState({
    company: '',
    contact: '',
    value: '',
    closingDate: '',
    stage: 'New',
  })

  useEffect(() => {
    const loadOpportunities = async () => {
      setLoading(true)
      setError('')

      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()

      if (sessionError || !sessionData.session) {
        setUserId(null)
        setError('Please sign in to access your pipeline.')
        setLoading(false)
        return
      }

      const currentUserId = sessionData.session.user.id
      setUserId(currentUserId)

      const { data, error: fetchError } = await supabase
        .from('opportunities')
        .select('*')
        .order('created_at', { ascending: false })

      if (fetchError) {
        setError(fetchError.message)
      } else {
        setOpportunities(
          (data || []).map((item) => ({
            id: item.id,
            company: item.company,
            contact: item.contact || '',
            value: item.value == null ? '' : String(item.value),
            closingDate: item.closing_date || '',
            stage: item.stage,
          }))
        )
      }

      setLoading(false)
    }

    void loadOpportunities()
  }, [])

  const addOpportunity = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!userId) {
      setError('Please sign in before adding an opportunity.')
      return
    }

    setSaving(true)
    setError('')

    const numericValue = form.value.trim()
      ? Number(form.value.replace(/[^0-9.-]/g, ''))
      : null

    if (
      numericValue !== null &&
      (!Number.isFinite(numericValue) || numericValue < 0)
    ) {
      setError('Please enter a valid deal value.')
      setSaving(false)
      return
    }

    const { data, error: insertError } = await supabase
      .from('opportunities')
      .insert({
        company: form.company.trim(),
        contact: form.contact.trim(),
        value: numericValue,
        closing_date: form.closingDate || null,
        stage: form.stage,
        created_by: userId,
      })
      .select()
      .single()

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    const newOpportunity: Opportunity = {
      id: data.id,
      company: data.company,
      contact: data.contact || '',
      value: data.value == null ? '' : String(data.value),
      closingDate: data.closing_date || '',
      stage: data.stage,
    }

    setOpportunities((current) => [newOpportunity, ...current])

    setForm({
      company: '',
      contact: '',
      value: '',
      closingDate: '',
      stage: 'New',
    })

    setShowForm(false)
    setSaving(false)
  }

  const updateStage = async (id: string, newStage: string) => {
    setError('')

    const { error: updateError } = await supabase
      .from('opportunities')
      .update({
        stage: newStage,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setOpportunities((current) =>
      current.map((item) =>
        item.id === id ? { ...item, stage: newStage } : item
      )
    )
  }

  const filtered = opportunities.filter((item) =>
    `${item.company} ${item.contact}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <div className="pipeline-page">
      <div className="pipeline-header">
        <div>
          <p className="eyebrow">MATIG TECHNOLOGIX</p>
          <h1>Sales Pipeline</h1>
          <p className="page-description">
            Track opportunities from first contact to closing.
          </p>
        </div>

        <button
          className="primary-action"
          onClick={() => setShowForm(!showForm)}
          disabled={!userId}
        >
          {showForm ? 'Cancel' : '+ Add Opportunity'}
        </button>
      </div>

      <div className="pipeline-summary">
        <article className="pipeline-stat">
          <span>Total Opportunities</span>
          <strong>{opportunities.length}</strong>
        </article>

        <article className="pipeline-stat">
          <span>Open Opportunities</span>
          <strong>
            {opportunities.filter(
              (item) => !['Won', 'Lost'].includes(item.stage)
            ).length}
          </strong>
        </article>

        <article className="pipeline-stat">
          <span>Won Deals</span>
          <strong>
            {opportunities.filter((item) => item.stage === 'Won').length}
          </strong>
        </article>

        <article className="pipeline-stat">
          <span>Lost Deals</span>
          <strong>
            {opportunities.filter((item) => item.stage === 'Lost').length}
          </strong>
        </article>
      </div>

      {error && (
        <p className="pipeline-error" role="alert">
          {error}
        </p>
      )}

      {showForm && (
        <form
          className="dashboard-panel pipeline-form"
          onSubmit={addOpportunity}
        >
          <div className="panel-heading">
            <div>
              <h2>New Opportunity</h2>
              <p>Add a potential business deal.</p>
            </div>
          </div>

          <div className="pipeline-form-grid">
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
              Deal Value
              <input
                value={form.value}
                onChange={(e) =>
                  setForm({ ...form, value: e.target.value })
                }
                placeholder="e.g. 5000"
                inputMode="decimal"
              />
            </label>

            <label>
              Expected Closing Date
              <input
                type="date"
                value={form.closingDate}
                onChange={(e) =>
                  setForm({ ...form, closingDate: e.target.value })
                }
              />
            </label>

            <label>
              Pipeline Stage
              <select
                value={form.stage}
                onChange={(e) =>
                  setForm({ ...form, stage: e.target.value })
                }
              >
                {stages.map((stage) => (
                  <option key={stage}>{stage}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="pipeline-form-actions">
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
              {saving ? 'Saving...' : 'Save Opportunity'}
            </button>
          </div>
        </form>
      )}

      <div className="pipeline-toolbar">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search companies or contacts..."
        />
        <span>{filtered.length} opportunities</span>
      </div>

      {loading ? (
        <div className="pipeline-column-empty">
          Loading opportunities...
        </div>
      ) : (
        <div className="pipeline-board">
          {stages.map((stage) => {
            const items = filtered.filter((item) => item.stage === stage)

            return (
              <section className="pipeline-column" key={stage}>
                <div className="pipeline-column-heading">
                  <h3>{stage}</h3>
                  <span>{items.length}</span>
                </div>

                <div className="pipeline-column-content">
                  {items.length > 0 ? (
                    items.map((item) => (
                      <article className="opportunity-card" key={item.id}>
                        <strong>{item.company}</strong>
                        <p>{item.contact || 'No contact specified'}</p>

                        <div className="opportunity-value">
                          {item.value || 'Value not specified'}
                        </div>

                        <small>
                          {item.closingDate || 'No closing date'}
                        </small>

                        <select
                          aria-label={`Change stage for ${item.company}`}
                          value={item.stage}
                          onChange={(e) =>
                            void updateStage(item.id, e.target.value)
                          }
                        >
                          {stages.map((option) => (
                            <option key={option}>{option}</option>
                          ))}
                        </select>
                      </article>
                    ))
                  ) : (
                    <div className="pipeline-column-empty">
                      No opportunities
                    </div>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
