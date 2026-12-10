import { Fragment } from 'react'

const PIPELINE = [
  { label: 'Upload PDF' },
  { label: 'Render pages' },
  { label: 'AI extraction' },
  { label: 'Scoring' },
  { label: 'Deal score' },
]

const PHASES = [
  {
    title: 'Upload and render',
    desc: 'Drop any vendor contract PDF. Each page is rendered to a high-resolution image for AI analysis.',
  },
  {
    title: 'AI extraction',
    desc: 'Claude vision reads every page and extracts key terms — pricing, duration, renewal clauses, fees, and data rights.',
  },
  {
    title: 'Scoring engine',
    desc: 'A weighted algorithm scores pricing against service benchmarks, terms against industry norms, and flexibility on cancellation and data ownership.',
  },
  {
    title: 'Results and negotiation',
    desc: 'Get a 0–100 Deal Score with Pricing, Terms, and Flexibility breakdowns — plus AI-generated negotiation talking points.',
  },
]

export default function HowItWorks({ onTryIt, onClose }) {
  function handleTryIt() {
    if (onClose) onClose()
    if (onTryIt) onTryIt()
  }

  function handleDismiss() {
    if (onClose) onClose()
  }

  return (
    <div className="hiw-overlay" onClick={handleDismiss}>
      <div className="hiw-modal" onClick={e => e.stopPropagation()}>
        <button className="hiw-close" onClick={handleDismiss} aria-label="Close">&times;</button>

        <div className="hiw-header">
          <h2>How Contract Scorer works</h2>
          <p>AI-powered vendor contract analysis for dealerships</p>
        </div>

        <div className="hiw-pipeline">
          {PIPELINE.map((s, i) => (
            <Fragment key={s.label}>
              <div className="hiw-node">
                <div className="hiw-node-num">{i + 1}</div>
                <div className="hiw-node-label">{s.label}</div>
              </div>
              {i < PIPELINE.length - 1 && (
                <div className="hiw-arrow">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 3l5 5-5 5" />
                  </svg>
                </div>
              )}
            </Fragment>
          ))}
        </div>

        <div className="hiw-phases">
          {PHASES.map((p, i) => (
            <div key={i} className="hiw-phase">
              <div className="hiw-phase-num">{i + 1}</div>
              <div className="hiw-phase-body">
                <h3>{p.title}</h3>
                <p>{p.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="hiw-cta">
          <button className="btn btn-primary btn-lg" onClick={handleTryIt}>
            Try it now
          </button>
          <p className="hiw-cta-sub">Process sample contracts or upload your own</p>
        </div>
      </div>
    </div>
  )
}
