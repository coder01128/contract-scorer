import { useMemo } from 'react'
import { SCORE_BANDS, ATTENTION_THRESHOLD, getScoreBand } from '../../lib/scoring'
import { formatDate, shortVendorName, ScoreCell, Verdict, StatusBadge, LoadingState, UploadIcon } from '../../lib/ui-utils'

const MARKET_COMPARISON_MIN = 3
const MAX_STRIP_LABELS = 12
const LABEL_GAP = 14 // score points a label needs before the next one on the same side

// Decide which side (above/below the strip) each dot's label goes on so labels
// don't collide. Labels that can't fit are dropped; the dot keeps its tooltip.
function layoutStrip(scored) {
  const sorted = [...scored].sort((a, b) => a.score_deal - b.score_deal)
  const last = { up: -Infinity, down: -Infinity }
  const showLabels = sorted.length <= MAX_STRIP_LABELS
  return sorted.map(c => {
    const s = c.score_deal
    const gapUp = s - last.up
    const gapDown = s - last.down
    let side = gapUp >= gapDown ? 'up' : 'down'
    const fits = (side === 'up' ? gapUp : gapDown) >= LABEL_GAP
    if (fits) last[side] = s
    return { contract: c, side, label: showLabels && fits }
  })
}

export default function Dashboard({ contracts, summary, loading, error, onSelectContract, onUpload, onRetry, onViewAll }) {
  const scored = useMemo(
    () => contracts.filter(c => c.status === 'scored' && c.score_deal != null),
    [contracts]
  )

  const bandCounts = useMemo(() => {
    const counts = Object.fromEntries(SCORE_BANDS.map(b => [b.key, 0]))
    scored.forEach(c => { counts[getScoreBand(c.score_deal).key]++ })
    return counts
  }, [scored])

  const attention = useMemo(
    () => scored.filter(c => c.score_deal < ATTENTION_THRESHOLD).sort((a, b) => a.score_deal - b.score_deal),
    [scored]
  )

  const unscoredCount = contracts.length - scored.length

  const categories = useMemo(() => {
    const map = {}
    contracts.forEach(c => { if (c.service_type) map[c.service_type] = (map[c.service_type] || 0) + 1 })
    return Object.entries(map).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [contracts])

  const scoredCount = summary?.total_contracts ?? 0
  const avg = scoredCount > 0 ? summary.avg_score : null
  const avgBand = getScoreBand(avg)

  const strip = useMemo(() => layoutStrip(scored), [scored])

  if (loading) return <LoadingState />

  if (error) {
    return (
      <div className="error-message">
        Failed to load dashboard: {error}
        <button className="btn btn-secondary btn-sm" onClick={onRetry}>Retry</button>
      </div>
    )
  }

  const recent = contracts.slice(0, 5)
  const lastUpload = contracts[0]?.created_at
  const showUnlock = categories.length > 0 && categories[0].count < MARKET_COMPARISON_MIN

  const meta = [
    `${scored.length} contract${scored.length === 1 ? '' : 's'} scored`,
    unscoredCount > 0 && `${unscoredCount} not scored yet`,
    lastUpload && `last upload ${formatDate(lastUpload)}`,
  ].filter(Boolean).join(' · ')

  let note
  if (scored.length === 0) note = 'No scored contracts yet. Upload a vendor contract to get its deal score.'
  else if (attention.length > 0) note = `${attention.length} of ${scored.length} scored contracts ${attention.length === 1 ? 'is' : 'are'} below ${ATTENTION_THRESHOLD}. Renegotiate or replace ${attention.length === 1 ? 'it' : 'them'}.`
  else note = `None of your contracts are below ${ATTENTION_THRESHOLD}.`

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-meta">{contracts.length === 0 ? 'No contracts uploaded yet' : meta}</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={onUpload}>
            <UploadIcon />
            Upload contract
          </button>
        </div>
      </div>

      <section className="dash-top">
        <div className="panel hero">
          <div className="hero-label">Portfolio average deal score</div>
          <div className="hero-score">
            <span className="hero-num">{avg ?? '—'}</span>
            <span className="hero-of">/ 100</span>
            {avgBand && <Verdict score={avg} />}
          </div>
          <p className="hero-note">{note}</p>

          {scored.length > 0 && (
            <>
              <div className="strip">
                <div className="strip-bands" aria-hidden="true">
                  {[...SCORE_BANDS].reverse().map((b, i, arr) => {
                    const next = arr[i + 1]
                    const width = (next ? next.min : 100) - b.min
                    return <div key={b.key} className={`tint-${b.key}`} style={{ width: `${width}%` }} />
                  })}
                </div>
                {avg != null && <div className="strip-avg" style={{ left: `${avg}%` }} aria-hidden="true" />}
                {strip.map(({ contract: c, side, label }) => {
                  const band = getScoreBand(c.score_deal)
                  const edge = c.score_deal < 6 ? ' edge-start' : c.score_deal > 94 ? ' edge-end' : ''
                  return (
                    <button
                      key={c.id}
                      className={`strip-dot fill-${band.key} ${side}${edge}`}
                      style={{ left: `${c.score_deal}%` }}
                      title={`${c.vendor_name} — ${c.score_deal}`}
                      aria-label={`${c.vendor_name}, score ${c.score_deal}`}
                      onClick={() => onSelectContract(c)}
                    >
                      {label && <span>{shortVendorName(c.vendor_name)}</span>}
                    </button>
                  )
                })}
              </div>
              <div className="strip-axis" aria-hidden="true">
                {[0, ...SCORE_BANDS.map(b => b.min).filter(m => m > 0).sort((a, b) => a - b), 100]
                  .filter(t => avg == null || Math.abs(t - avg) >= 8)
                  .map(t => <span key={t} style={{ left: `${t}%` }}>{t}</span>)}
                {avg != null && <span className="strip-axis-avg" style={{ left: `${avg}%` }}>avg {avg}</span>}
              </div>
            </>
          )}

          <div className="band-counts">
            {SCORE_BANDS.map(b => (
              <div key={b.key}>
                <b>{bandCounts[b.key]}</b>
                <span><i className={`fill-${b.key}`} />{b.label} · {b.range}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel attn">
          <div className="panel-head">
            <h2>Needs attention</h2>
            <span className="panel-head-meta">{attention.length} below {ATTENTION_THRESHOLD}</span>
          </div>
          {attention.length === 0 ? (
            <div className="empty-state empty-state--compact">
              <p>{scored.length === 0 ? 'Scored contracts below 40 will show up here.' : 'Nothing to flag. Every scored contract is 40 or above.'}</p>
            </div>
          ) : (
            <ul className="attn-list">
              {attention.map(c => (
                <li key={c.id}>
                  <button className="attn-item" onClick={() => onSelectContract(c)}>
                    <span className="attn-score">{c.score_deal}</span>
                    <span className="attn-info">
                      <b>{c.vendor_name}</b>
                      <span>{c.service_type || 'Uncategorised'} · {formatDate(c.created_at)}</span>
                      <span className="attn-go">
                        {Array.isArray(c.negotiation_points) && c.negotiation_points.length > 0
                          ? `${c.negotiation_points.length} negotiation point${c.negotiation_points.length === 1 ? '' : 's'} →`
                          : 'View contract →'}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {attention.length > 0 && (
            <div className="panel-foot">Walk away or renegotiate entirely.</div>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head panel-head--ruled">
          <h2>Recent contracts</h2>
          {contracts.length > 0 && <button className="link" onClick={onViewAll}>View all →</button>}
        </div>
        {recent.length === 0 ? (
          <div className="empty-state">
            <h3>No contracts yet</h3>
            <p>Upload a vendor contract, or run the demo from the upload dialog to process sample contracts.</p>
            <button className="btn btn-primary" onClick={onUpload}><UploadIcon />Upload contract</button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Category</th>
                  <th>Score</th>
                  <th>Verdict</th>
                  <th className="r">Uploaded</th>
                  <th className="chev" aria-hidden="true"></th>
                </tr>
              </thead>
              <tbody>
                {recent.map(c => (
                  <tr key={c.id} className="clickable" onClick={() => onSelectContract(c)}>
                    <td className="cell-strong">{c.vendor_name || c.file_name}</td>
                    <td className="text-2">{c.service_type || '—'}</td>
                    {c.status === 'scored' ? (
                      <>
                        <td><ScoreCell score={c.score_deal} /></td>
                        <td><Verdict score={c.score_deal} /></td>
                      </>
                    ) : (
                      <td colSpan={2}><StatusBadge status={c.status} /></td>
                    )}
                    <td className="r text-2">{formatDate(c.created_at)}</td>
                    <td className="chev" aria-hidden="true">›</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {showUnlock && (
          <div className="unlock">
            <span><b>Market comparison</b> unlocks at {MARKET_COMPARISON_MIN} contracts in one category.</span>
            {categories.slice(0, 4).map(cat => (
              <span key={cat.name}>
                {cat.name}
                <span className="pip" aria-label={`${cat.count} of ${MARKET_COMPARISON_MIN}`}>
                  {Array.from({ length: MARKET_COMPARISON_MIN }, (_, i) => <i key={i} className={i < cat.count ? 'on' : ''} />)}
                </span>
              </span>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
