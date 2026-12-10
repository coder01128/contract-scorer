import { SCORE_BANDS, ATTENTION_THRESHOLD } from '../../lib/scoring'

const WEIGHTS = [
  { label: 'Pricing', pct: 40 },
  { label: 'Terms', pct: 30 },
  { label: 'Flexibility', pct: 30 },
]

const ROLE_LABELS = { owner: 'Owner', admin: 'Admin', member: 'Member' }

export default function SettingsPage({ dealershipName, userEmail, role }) {
  return (
    <div className="settings">
      <div className="page-head">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-meta">Your account and how contracts are scored</p>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head"><h2>Account</h2></div>
        <div className="panel-body settings-grid">
          <div>
            <label htmlFor="set-dealership">Dealership</label>
            <input id="set-dealership" className="field-input" value={dealershipName || 'Not linked to a dealership'} readOnly />
          </div>
          <div>
            <label htmlFor="set-email">Signed in as</label>
            <input id="set-email" className="field-input" value={userEmail || ''} readOnly />
          </div>
          <div>
            <label htmlFor="set-role">Role</label>
            <input id="set-role" className="field-input" value={ROLE_LABELS[role] || '—'} readOnly />
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Scoring weights</h2>
          <span className="panel-head-meta">Deal score = weighted average of three sub-scores</span>
        </div>
        <div className="panel-body">
          {WEIGHTS.map(w => (
            <div key={w.label} className="weight-row">
              <b>{w.label}</b>
              <span className="bar-track"><i style={{ width: `${w.pct}%` }} /></span>
              <span>{w.pct}%</span>
            </div>
          ))}
          <p className="settings-note">Weights are fixed for all dealerships.</p>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Verdict bands</h2>
          <span className="panel-head-meta">Contracts under {ATTENTION_THRESHOLD} are flagged as needing attention</span>
        </div>
        <div className="panel-body">
          <ul className="band-list">
            {SCORE_BANDS.map(b => (
              <li key={b.key} className={`tint-${b.key}`}>
                <b className={`tone-${b.key}`}>{b.label}</b>
                <span>{b.range}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
