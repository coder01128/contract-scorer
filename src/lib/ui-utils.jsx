import { supabase } from './supabase'
import { getScoreBand } from './scoring'

export function formatCurrency(val) {
  if (val == null) return '—'
  return '$' + Number(val).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
}

export function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatTime(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

// Short display name for tight spaces (chart labels): drops corporate suffixes,
// keeps the first word or two while it stays readable.
const NAME_SUFFIXES = /\b(llc|inc|ltd|corp|co|technologies|solutions|systems|group)\b\.?/gi
export function shortVendorName(name, max = 14) {
  if (!name) return '—'
  const words = name.replace(NAME_SUFFIXES, '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return name.slice(0, max)
  let out = words[0]
  for (const w of words.slice(1)) {
    if (w === '&' || (out + ' ' + w).length > max) break
    out += ' ' + w
  }
  return out.length > max ? out.slice(0, max - 1) + '…' : out
}

// Opens the original PDF from Supabase Storage in a new tab (signed URL, 5 min).
export async function openContractPdf(filePath) {
  if (!filePath) return { error: 'No file stored for this contract.' }
  const { data, error } = await supabase.storage.from('contracts').createSignedUrl(filePath, 300)
  if (error) return { error: error.message }
  window.open(data.signedUrl, '_blank', 'noopener')
  return { error: null }
}

// Score number + thin bar, coloured by verdict band.
export function ScoreCell({ score }) {
  if (score == null) return <span className="text-2">—</span>
  const band = getScoreBand(score)
  return (
    <span className="score-cell">
      <b>{score}</b>
      <span className="score-cell-bar"><i className={`fill-${band.key}`} style={{ width: `${score}%` }} /></span>
    </span>
  )
}

// Verdict label with a status dot.
export function Verdict({ score }) {
  const band = getScoreBand(score)
  if (!band) return <span className="text-2">—</span>
  return <span className={`verdict tone-${band.key}`}><i className={`fill-${band.key}`} />{band.label}</span>
}

const STATUS_LABELS = { pending: 'Awaiting extraction', extracting: 'Extracting…', failed: 'Extraction failed' }

export function StatusBadge({ status }) {
  return <span className={`status-badge status-badge--${status}`}>{STATUS_LABELS[status] || status}</span>
}

export function LoadingState() {
  return <div className="loading-screen loading-screen--inline"><span className="spinner" /></div>
}

export function UploadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 11V2.5M4.5 6L8 2.5 11.5 6M2.5 11v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2" />
    </svg>
  )
}
