import { useMemo } from 'react'
import { getScoreBand } from '../../lib/scoring'
import { formatCurrency, formatDate, Verdict, LoadingState } from '../../lib/ui-utils'

const SUBSCORES = [
  { field: 'score_pricing', label: 'Pricing', weight: 40 },
  { field: 'score_terms', label: 'Terms', weight: 30 },
  { field: 'score_flexibility', label: 'Flexibility', weight: 30 },
]

export default function ReportsPage({ contracts, loading }) {
  const scored = useMemo(() =>
    contracts.filter(c => c.status === 'scored' && c.score_deal != null)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  , [contracts])

  if (loading) return <LoadingState />

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-meta">One summary per scored contract · {scored.length} total</p>
        </div>
        {scored.length > 0 && (
          <div className="page-actions">
            <button className="btn btn-secondary" onClick={() => window.print()}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 6V1.5h8V6" /><rect x="2" y="6" width="12" height="6" rx="1" /><path d="M4 10h8v4.5H4z" />
              </svg>
              Print report
            </button>
          </div>
        )}
      </div>

      {scored.length === 0 ? (
        <section className="panel">
          <div className="empty-state">
            <h3>No reports yet</h3>
            <p>A report is generated for every contract once it has been scored.</p>
          </div>
        </section>
      ) : (
        <div className="report-list">
          {scored.map(c => {
            const points = Array.isArray(c.negotiation_points) ? c.negotiation_points.slice(0, 3) : []
            return (
              <article key={c.id} className="panel report">
                <div className="report-head">
                  <div>
                    <h2>{c.vendor_name}</h2>
                    <p>{[c.service_type, formatDate(c.created_at)].filter(Boolean).join(' · ')}</p>
                  </div>
                  <div className="report-score">
                    <div className="report-score-num">{c.score_deal}</div>
                    <Verdict score={c.score_deal} />
                  </div>
                </div>

                <div className="report-scores">
                  {SUBSCORES.map(s => {
                    const score = c[s.field]
                    const band = getScoreBand(score)
                    return (
                      <div key={s.field} className="report-score-row">
                        <div className="breakdown-label"><b>{s.label} · {score ?? '—'}</b><span>{s.weight}%</span></div>
                        <div className="bar-track"><i className={band ? `fill-${band.key}` : ''} style={{ width: `${score ?? 0}%` }} /></div>
                      </div>
                    )
                  })}
                </div>

                <div className="report-facts">
                  <span>Monthly cost <b>{formatCurrency(c.monthly_cost)}</b></span>
                  <span>Term <b>{c.term_months != null ? `${c.term_months} months` : '—'}</b></span>
                  <span>Auto-renewal <b>{c.auto_renewal === true ? 'Yes' : c.auto_renewal === false ? 'No' : '—'}</b></span>
                  <span>Cancellation notice <b>{c.cancellation_notice_days != null ? `${c.cancellation_notice_days} days` : '—'}</b></span>
                </div>

                {points.length > 0 && (
                  <div className="report-points">
                    <h3>Top negotiation points</h3>
                    <ol>{points.map((p, i) => <li key={i}>{p}</li>)}</ol>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}
