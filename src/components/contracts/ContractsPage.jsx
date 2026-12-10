import { useState, useEffect, useMemo, useRef } from 'react'
import { SCORE_BANDS, getScoreBand, getScoreLabel } from '../../lib/scoring'
import { formatCurrency, formatDate, openContractPdf, ScoreCell, Verdict, StatusBadge, LoadingState, UploadIcon } from '../../lib/ui-utils'

const ITEMS_PER_PAGE = 10

const TERM_OPTIONS = [
  { value: '12', label: 'Up to 12 months' },
  { value: '24', label: '13–24 months' },
  { value: '36', label: '25–36 months' },
  { value: '36+', label: 'Over 36 months' },
]

const VERDICT_OPTIONS = [...SCORE_BANDS].sort((a, b) => a.label.localeCompare(b.label))

const COLUMNS = [
  { field: 'vendor_name', label: 'Vendor' },
  { field: 'service_type', label: 'Category' },
  { field: 'score_deal', label: 'Score' },
  { field: null, label: 'Verdict' },
  { field: 'monthly_cost', label: 'Monthly cost', align: 'r' },
  { field: 'term_months', label: 'Term', align: 'r' },
  { field: 'created_at', label: 'Uploaded', align: 'r' },
]

export default function ContractsPage({ contracts, loading, onSelectContract, onUpload, initialVendorFilter, onClearVendorFilter, focusSearchKey }) {
  const [sortField, setSortField] = useState('created_at')
  const [sortDir, setSortDir] = useState('desc')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterVendor, setFilterVendor] = useState(initialVendorFilter || '')
  const [filterServiceType, setFilterServiceType] = useState('')
  const [filterVerdict, setFilterVerdict] = useState('')
  const [filterTerm, setFilterTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [downloadError, setDownloadError] = useState(null)
  const searchRef = useRef(null)

  useEffect(() => {
    if (initialVendorFilter) setFilterVendor(initialVendorFilter)
  }, [initialVendorFilter])

  useEffect(() => {
    if (focusSearchKey > 0 && !loading) searchRef.current?.focus()
  }, [focusSearchKey, loading])

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, filterVendor, filterServiceType, filterVerdict, filterTerm])

  const filtered = useMemo(() => contracts.filter(c => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      if (!(c.vendor_name?.toLowerCase().includes(q) || c.service_type?.toLowerCase().includes(q) || c.file_name?.toLowerCase().includes(q)))
        return false
    }
    if (filterVendor && c.vendor_name !== filterVendor) return false
    if (filterServiceType && c.service_type !== filterServiceType) return false
    if (filterVerdict && getScoreBand(c.score_deal)?.key !== filterVerdict) return false
    if (filterTerm) {
      const months = c.term_months
      if (months == null) return false
      if (filterTerm === '12' && months > 12) return false
      if (filterTerm === '24' && (months <= 12 || months > 24)) return false
      if (filterTerm === '36' && (months <= 24 || months > 36)) return false
      if (filterTerm === '36+' && months <= 36) return false
    }
    return true
  }), [contracts, searchQuery, filterVendor, filterServiceType, filterVerdict, filterTerm])

  const sorted = useMemo(() => {
    const copy = [...filtered]
    copy.sort((a, b) => {
      let av = a[sortField], bv = b[sortField]
      if (av == null && bv == null) return 0
      if (av == null) return 1
      if (bv == null) return -1
      if (typeof av === 'string') av = av.toLowerCase()
      if (typeof bv === 'string') bv = bv.toLowerCase()
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return copy
  }, [filtered, sortField, sortDir])

  const totalPages = Math.max(1, Math.ceil(sorted.length / ITEMS_PER_PAGE))
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return sorted.slice(start, start + ITEMS_PER_PAGE)
  }, [sorted, currentPage])

  const uniqueVendors = useMemo(() => [...new Set(contracts.map(c => c.vendor_name).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [contracts])
  const uniqueServiceTypes = useMemo(() => [...new Set(contracts.map(c => c.service_type).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [contracts])

  const hasFilters = Boolean(searchQuery || filterVendor || filterServiceType || filterVerdict || filterTerm)

  function handleSort(field) {
    if (sortField === field) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortField(field); setSortDir(field === 'created_at' || field === 'score_deal' ? 'desc' : 'asc') }
  }

  function resetFilters() {
    setSearchQuery(''); setFilterVendor(''); setFilterServiceType(''); setFilterVerdict(''); setFilterTerm('')
    if (onClearVendorFilter) onClearVendorFilter()
  }

  async function handleDownload(c) {
    setDownloadError(null)
    const { error } = await openContractPdf(c.file_path)
    if (error) setDownloadError(`Could not open ${c.file_name || 'the PDF'}: ${error}`)
  }

  function exportCSV() {
    const headers = ['Vendor', 'Category', 'Deal score', 'Verdict', 'Monthly cost', 'Term (months)', 'Uploaded']
    const rows = sorted.map(c => [
      c.vendor_name || '', c.service_type || '', c.score_deal ?? '', c.score_deal != null ? getScoreLabel(c.score_deal) : '',
      c.monthly_cost ?? '', c.term_months ?? '', c.created_at ? new Date(c.created_at).toLocaleDateString() : '',
    ])
    const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url; a.download = 'contracts.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <LoadingState />

  const first = sorted.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1
  const lastShown = Math.min(currentPage * ITEMS_PER_PAGE, sorted.length)

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Contracts</h1>
          <p className="page-meta">{contracts.length} contract{contracts.length === 1 ? '' : 's'} uploaded</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={onUpload}><UploadIcon />Upload contract</button>
        </div>
      </div>

      {downloadError && <div className="error-message">{downloadError}</div>}

      <section className="panel">
        {contracts.length === 0 ? (
          <div className="empty-state">
            <h3>No contracts yet</h3>
            <p>Upload a vendor contract, or run the demo from the upload dialog to process sample contracts.</p>
            <button className="btn btn-primary" onClick={onUpload}><UploadIcon />Upload contract</button>
          </div>
        ) : (
          <>
            <div className="toolbar">
              <label className="search-field">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="7" cy="7" r="5" /><path d="M11 11l3 3" /></svg>
                <input ref={searchRef} type="search" placeholder="Search vendor, category or file" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} aria-label="Search contracts" />
              </label>
              <FilterSelect value={filterVendor} onChange={setFilterVendor} label="All vendors" options={uniqueVendors.map(v => ({ value: v, label: v }))} />
              <FilterSelect value={filterServiceType} onChange={setFilterServiceType} label="All categories" options={uniqueServiceTypes.map(t => ({ value: t, label: t }))} />
              <FilterSelect value={filterVerdict} onChange={setFilterVerdict} label="All verdicts" options={VERDICT_OPTIONS.map(b => ({ value: b.key, label: `${b.label} (${b.range})` }))} />
              <FilterSelect value={filterTerm} onChange={setFilterTerm} label="All terms" options={TERM_OPTIONS} />
              {hasFilters && <button className="btn btn-ghost btn-sm" onClick={resetFilters}>Clear filters</button>}
              <span className="toolbar-spacer" />
              <button className="btn btn-secondary btn-sm" onClick={exportCSV} disabled={sorted.length === 0}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 9v3H2V9" /><path d="M4 5l3 3 3-3M7 8V1" /></svg>
                Export CSV
              </button>
            </div>

            {sorted.length === 0 ? (
              <div className="empty-state">
                <h3>No contracts match these filters</h3>
                <p>Try a different search or clear the filters.</p>
                <button className="btn btn-secondary" onClick={resetFilters}>Clear filters</button>
              </div>
            ) : (
              <>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        {COLUMNS.map(col => (
                          <th key={col.label} className={col.align || ''} aria-sort={col.field && sortField === col.field ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                            {col.field ? (
                              <button className={`th-sort${sortField === col.field ? ' active' : ''}`} onClick={() => handleSort(col.field)}>
                                {col.label}
                                {sortField === col.field && <span className="sort-arrow" aria-hidden="true">{sortDir === 'asc' ? '↑' : '↓'}</span>}
                              </button>
                            ) : col.label}
                          </th>
                        ))}
                        <th className="col-icon"><span className="sr-only">PDF</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.map(c => (
                        <tr key={c.id} className="clickable" onClick={() => onSelectContract(c)}>
                          <td>
                            <span className="cell-strong">{c.vendor_name || c.file_name}</span>
                            {c.vendor_name && c.file_name && <span className="cell-sub">{c.file_name}</span>}
                          </td>
                          <td className="text-2">{c.service_type || '—'}</td>
                          {c.status === 'scored' ? (
                            <>
                              <td><ScoreCell score={c.score_deal} /></td>
                              <td><Verdict score={c.score_deal} /></td>
                            </>
                          ) : (
                            <td colSpan={2}><StatusBadge status={c.status} /></td>
                          )}
                          <td className="r">{c.status === 'scored' ? formatCurrency(c.monthly_cost) : '—'}</td>
                          <td className="r">{c.term_months != null ? `${c.term_months} mo` : '—'}</td>
                          <td className="r text-2">{formatDate(c.created_at)}</td>
                          <td className="col-icon" onClick={e => e.stopPropagation()}>
                            {c.file_path && (
                              <button className="icon-btn" onClick={() => handleDownload(c)} title="Open original PDF" aria-label={`Open original PDF for ${c.vendor_name || c.file_name}`}>
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.5 1.5H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5z" /><path d="M9.5 1.5V5H13M8 7.5v4M6 9.5l2 2 2-2" /></svg>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="table-footer">
                  <span>Showing {first}–{lastShown} of {sorted.length}</span>
                  {totalPages > 1 && (
                    <div className="pagination">
                      <button className="page-btn" disabled={currentPage <= 1} onClick={() => setCurrentPage(p => p - 1)} aria-label="Previous page">‹</button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                        <button key={p} className={`page-btn${currentPage === p ? ' active' : ''}`} onClick={() => setCurrentPage(p)} aria-current={currentPage === p ? 'page' : undefined}>{p}</button>
                      ))}
                      <button className="page-btn" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)} aria-label="Next page">›</button>
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </section>
    </>
  )
}

function FilterSelect({ value, onChange, label, options }) {
  return (
    <select className={`select${value ? ' is-set' : ''}`} value={value} onChange={e => onChange(e.target.value)} aria-label={label}>
      <option value="">{label}</option>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}
