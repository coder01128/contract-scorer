import { useState } from 'react'
import { getScoreBand } from '../../lib/scoring'
import { formatCurrency, formatDate, openContractPdf, Verdict } from '../../lib/ui-utils'

const SUBSCORES = [
  { field: 'score_pricing', label: 'Pricing', weight: 40 },
  { field: 'score_terms', label: 'Terms', weight: 30 },
  { field: 'score_flexibility', label: 'Flexibility', weight: 30 },
]

const STATUS_COPY = {
  pending: { title: 'Awaiting extraction', body: 'This contract has been uploaded but not analysed yet.' },
  extracting: { title: 'Extracting contract data', body: 'The AI is reading this contract. This usually takes under a minute.' },
  failed: { title: 'Extraction failed', body: 'The AI could not read usable data from this contract. Try uploading it again.' },
}

function AccordionSection({ title, count, defaultOpen, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="panel accordion">
      <button className="accordion-header" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <h2>{title}{count != null && <span className="count">{count}</span>}</h2>
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
          className={`accordion-chevron${open ? ' accordion-chevron--open' : ''}`} aria-hidden="true">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>
      <div className={`accordion-body${open ? ' accordion-body--open' : ''}`}>{children}</div>
    </section>
  )
}

function yesNo(v) {
  return v === true ? 'Yes' : v === false ? 'No' : '—'
}

export default function ContractDetail({ contract: c, onBack }) {
  const [pdfError, setPdfError] = useState(null)

  async function handleOpenPdf() {
    setPdfError(null)
    const { error } = await openContractPdf(c.file_path)
    if (error) setPdfError('Could not open the original PDF: ' + error)
  }

  const back = (
    <button className="detail-back" onClick={onBack}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
      Back
    </button>
  )

  if (c.status !== 'scored') {
    const copy = STATUS_COPY[c.status] || { title: c.status, body: '' }
    return (
      <div>
        {back}
        <section className="panel state-panel">
          <svg width="32" height="32" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9.5 1.5H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5z" /><path d="M9.5 1.5V5H13" />
          </svg>
          <h2>{c.file_name}</h2>
          <p><b>{copy.title}.</b> {copy.body}</p>
          {c.status === 'extracting' && <span className="spinner" />}
        </section>
      </div>
    )
  }

  const additionalFees = Array.isArray(c.additional_fees) ? c.additional_fees : []
  const keyClauses = Array.isArray(c.key_clauses) ? c.key_clauses : []
  const negotiationPoints = Array.isArray(c.negotiation_points) ? c.negotiation_points : []

  const facts = [
    ['Vendor', c.vendor_name || '—'],
    ['Category', c.service_type || '—'],
    ['Monthly cost', formatCurrency(c.monthly_cost)],
    ['Contract term', c.term_months != null ? `${c.term_months} months` : '—'],
    ['Auto-renewal', yesNo(c.auto_renewal)],
    ['Price escalator', c.escalator_pct != null ? `${c.escalator_pct}% per year` : 'None'],
    ['Cancellation notice', c.cancellation_notice_days != null ? `${c.cancellation_notice_days} days` : '—'],
    ['Early termination fee', c.early_termination_fee != null ? formatCurrency(c.early_termination_fee) : 'None'],
    ['Data exportable', yesNo(c.data_exportable)],
    ['Data ownership', c.data_ownership ? c.data_ownership[0].toUpperCase() + c.data_ownership.slice(1) : '—'],
  ]

  return (
    <div>
      {back}

      <div className="detail-head">
        <div>
          <h1>{c.vendor_name}</h1>
          <p className="detail-meta">
            {[c.service_type, `uploaded ${formatDate(c.created_at)}`, c.file_name].filter(Boolean).join(' · ')}
          </p>
          {c.file_path && (
            <button className="btn btn-primary" onClick={handleOpenPdf}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.5 1.5H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5z" /><path d="M9.5 1.5V5H13" /></svg>
              View original document
            </button>
          )}
        </div>
        <div className="detail-score">
          <div className="detail-score-num">{c.score_deal}<small>/ 100</small></div>
          <Verdict score={c.score_deal} />
        </div>
      </div>

      {pdfError && <div className="error-message">{pdfError}</div>}

      <section className="panel breakdown" aria-label="Score breakdown">
        {SUBSCORES.map(s => {
          const score = c[s.field]
          const band = getScoreBand(score)
          return (
            <div key={s.field} className="breakdown-item">
              <div className="breakdown-label"><b>{s.label}</b><span>{s.weight}% of deal score</span></div>
              <div className={`breakdown-num${band ? ` tone-${band.key}` : ''}`}>{score ?? '—'}</div>
              <div className="bar-track"><i className={band ? `fill-${band.key}` : ''} style={{ width: `${score ?? 0}%` }} /></div>
            </div>
          )
        })}
      </section>

      <AccordionSection title="Negotiation points" count={negotiationPoints.length} defaultOpen>
        {negotiationPoints.length > 0 ? (
          <ol className="negotiation-list">
            {negotiationPoints.map((point, i) => (
              <li key={i} className="negotiation-item">
                <span className="negotiation-num">{i + 1}</span>
                <span>{point}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="no-negotiation-points">This contract scores well. No major negotiation points identified.</p>
        )}
      </AccordionSection>

      {keyClauses.length > 0 && (
        <AccordionSection title="Key clauses" count={keyClauses.length} defaultOpen>
          <ul className="clause-list">
            {keyClauses.map((clause, i) => <li key={i}>{clause}</li>)}
          </ul>
        </AccordionSection>
      )}

      <AccordionSection title="Extracted contract data" defaultOpen={false}>
        <dl className="facts">
          {facts.map(([label, value]) => (
            <div key={label} className="fact">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          {additionalFees.length > 0 && (
            <div className="fact fact--full">
              <dt>Additional fees</dt>
              <dd>
                <ul className="fee-list">
                  {additionalFees.map((fee, i) => (
                    <li key={i}>{fee.name}<span>{formatCurrency(fee.amount)}</span></li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
        </dl>
      </AccordionSection>
    </div>
  )
}
