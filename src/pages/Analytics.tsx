
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type BreakdownItem = {
  name: string
  count: number
}

type AnalyticsData = {
  totalLeads: number
  qualifiedLeads: number
  activeOpportunities: number
  completedFollowUps: number
  pipelineValue: number
  totalCampaigns: number
  leadBreakdown: BreakdownItem[]
  pipelineBreakdown: BreakdownItem[]
  followUpBreakdown: BreakdownItem[]
  campaignBreakdown: BreakdownItem[]
}

const emptyData: AnalyticsData = {
  totalLeads: 0,
  qualifiedLeads: 0,
  activeOpportunities: 0,
  completedFollowUps: 0,
  pipelineValue: 0,
  totalCampaigns: 0,
  leadBreakdown: [],
  pipelineBreakdown: [],
  followUpBreakdown: [],
  campaignBreakdown: [],
}

function createBreakdown(values: string[]): BreakdownItem[] {
  const counts = new Map<string, number>()

  values.forEach((value) => {
    const name = value || 'Unspecified'
    counts.set(name, (counts.get(name) || 0) + 1)
  })

  return Array.from(counts, ([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
}

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value)
}

function BreakdownList({
  items,
}: {
  items: BreakdownItem[]
}) {
  const maximum = Math.max(...items.map((item) => item.count), 1)

  if (!items.length) {
    return <p className="analytics-no-data">No records available yet.</p>
  }

  return (
    <div className="analytics-breakdown">
      {items.map((item) => (
        <div className="analytics-breakdown-item" key={item.name}>
          <div className="analytics-breakdown-label">
            <span>{item.name}</span>
            <strong>{formatNumber(item.count)}</strong>
          </div>

          <div
            className="analytics-bar-track"
            role="progressbar"
            aria-label={`${item.name}: ${item.count}`}
            aria-valuenow={item.count}
            aria-valuemin={0}
            aria-valuemax={maximum}
          >
            <div
              className="analytics-bar-fill"
              style={{
                width: `${(item.count / maximum) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Analytics() {
  const [data, setData] = useState<AnalyticsData>(emptyData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    const loadAnalytics = async () => {
      setLoading(true)
      setError('')

      const [
        leadsResult,
        opportunitiesResult,
        followUpsResult,
        campaignsResult,
      ] = await Promise.all([
        supabase
          .from('leads')
          .select('status'),

        supabase
          .from('opportunities')
          .select('stage, value'),

        supabase
          .from('follow_ups')
          .select('status'),

        supabase
          .from('campaigns')
          .select('status'),
      ])

      if (!mounted) return

      const firstError =
        leadsResult.error ||
        opportunitiesResult.error ||
        followUpsResult.error ||
        campaignsResult.error

      if (firstError) {
        setError(firstError.message)
        setLoading(false)
        return
      }

      const leads = leadsResult.data || []
      const opportunities = opportunitiesResult.data || []
      const followUps = followUpsResult.data || []
      const campaigns = campaignsResult.data || []

      const leadBreakdown = createBreakdown(
        leads.map((item) => item.status)
      )

      const pipelineBreakdown = createBreakdown(
        opportunities.map((item) => item.stage)
      )

      const followUpBreakdown = createBreakdown(
        followUps.map((item) => item.status)
      )

      const campaignBreakdown = createBreakdown(
        campaigns.map((item) => item.status)
      )

      const activeOpportunities = opportunities.filter(
        (item) => !['Won', 'Lost'].includes(item.stage)
      )

      const pipelineValue = activeOpportunities.reduce(
        (total, item) => total + Number(item.value || 0),
        0
      )

      setData({
        totalLeads: leads.length,
        qualifiedLeads: leads.filter(
          (item) => item.status === 'Qualified'
        ).length,
        activeOpportunities: activeOpportunities.length,
        completedFollowUps: followUps.filter(
          (item) => item.status === 'Completed'
        ).length,
        pipelineValue,
        totalCampaigns: campaigns.length,
        leadBreakdown,
        pipelineBreakdown,
        followUpBreakdown,
        campaignBreakdown,
      })

      setLoading(false)
    }

    void loadAnalytics()

    return () => {
      mounted = false
    }
  }, [])

  const metrics = [
    {
      label: 'Total Leads',
      value: data.totalLeads,
      description: 'All recorded leads',
      icon: '◎',
    },
    {
      label: 'Qualified Leads',
      value: data.qualifiedLeads,
      description: 'Leads marked qualified',
      icon: '✓',
    },
    {
      label: 'Active Opportunities',
      value: data.activeOpportunities,
      description: 'Open pipeline opportunities',
      icon: '⇢',
    },
    {
      label: 'Completed Follow-ups',
      value: data.completedFollowUps,
      description: 'Successfully completed',
      icon: '◷',
    },
  ]

  return (
    <section className="analytics-page">
      <div className="analytics-header">
        <div>
          <h1>Analytics</h1>
          <p>Monitor your CRM performance and business activity.</p>
        </div>

        <span className="analytics-period">All Time</span>
      </div>

      {error && (
        <div className="analytics-error" role="alert">
          Analytics could not be loaded: {error}
        </div>
      )}

      <div className="analytics-metrics">
        {metrics.map((metric) => (
          <div className="analytics-metric-card" key={metric.label}>
            <div className="analytics-metric-top">
              <span>{metric.label}</span>
              <span className="analytics-metric-icon">{metric.icon}</span>
            </div>

            <strong>
              {loading ? '...' : formatNumber(metric.value)}
            </strong>

            <small>{metric.description}</small>
          </div>
        ))}
      </div>

      <div className="analytics-grid">
        <div className="analytics-panel">
          <h2>Lead Performance</h2>
          <p className="analytics-panel-description">
            Lead distribution by status
          </p>

          {loading ? (
            <div className="analytics-empty">
              <p>Loading lead performance...</p>
            </div>
          ) : (
            <BreakdownList items={data.leadBreakdown} />
          )}
        </div>

        <div className="analytics-panel">
          <h2>Pipeline Overview</h2>
          <p className="analytics-panel-description">
            Opportunities grouped by stage
          </p>

          <div className="analytics-value-summary">
            <span>Active Pipeline Value</span>
            <strong>
              {loading ? '...' : formatNumber(data.pipelineValue)}
            </strong>
          </div>

          {loading ? (
            <div className="analytics-empty">
              <p>Loading pipeline...</p>
            </div>
          ) : (
            <BreakdownList items={data.pipelineBreakdown} />
          )}
        </div>

        <div className="analytics-panel analytics-wide">
          <h2>Activity Overview</h2>
          <p className="analytics-panel-description">
            Follow-up and campaign activity
          </p>

          <div className="analytics-activity-grid">
            <div>
              <h3>Follow-ups</h3>
              {loading ? (
                <p>Loading...</p>
              ) : (
                <BreakdownList items={data.followUpBreakdown} />
              )}
            </div>

            <div>
              <h3>Campaigns</h3>
              <div className="analytics-campaign-total">
                <strong>
                  {loading ? '...' : formatNumber(data.totalCampaigns)}
                </strong>
                <span>Total campaigns</span>
              </div>

              {loading ? (
                <p>Loading...</p>
              ) : (
                <BreakdownList items={data.campaignBreakdown} />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
