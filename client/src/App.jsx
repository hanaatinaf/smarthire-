import { useState, useEffect, useCallback } from 'react'

const STATUS_COLORS = {
  'Applied': '#6b7dff',
  'Phone Screen': '#f5a623',
  'Interview': '#9b59b6',
  'Offer': '#2ecc71',
  'Rejected': '#ff6b6b',
}

const TODAY = new Date().toISOString().split('T')[0]

function extractMatchScore(aiAnalysis) {
  if (!aiAnalysis) return null
  const match = aiAnalysis.match(/(\d{1,3})\s*%/i)
  return match ? parseInt(match[1]) : null
}

function formatAIAnalysis(text) {
  if (!text) return null
  const lines = text.split('\n')
  return lines.map((line, i) => {
    const trimmed = line.trim()
    if (!trimmed) return <br key={i} />
    if (/^#{1,3}\s/.test(trimmed)) {
      const content = trimmed.replace(/^#{1,3}\s/, '')
      return <h4 key={i} style={{ color: '#6b7dff', margin: '12px 0 6px', fontSize: '0.95rem', fontWeight: 700 }}>{content}</h4>
    }
    if (/^\*\*(.+)\*\*/.test(trimmed)) {
      return <p key={i} style={{ margin: '4px 0', fontWeight: 700, color: '#e0e0e0' }}>{trimmed.replace(/\*\*/g, '')}</p>
    }
    if (/^[-*•]\s/.test(trimmed)) {
      return <li key={i} style={{ margin: '3px 0 3px 16px', color: '#c8c8c8', lineHeight: 1.5 }}>{trimmed.replace(/^[-*•]\s/, '')}</li>
    }
    if (/^\d+[.)]\s/.test(trimmed)) {
      return <li key={i} style={{ margin: '3px 0 3px 16px', color: '#c8c8c8', lineHeight: 1.5, listStyleType: 'decimal' }}>{trimmed.replace(/^\d+[.)]\s/, '')}</li>
    }
    return <p key={i} style={{ margin: '4px 0', color: '#c8c8c8', lineHeight: 1.5 }}>{trimmed}</p>
  })
}

function StatusBadge({ status }) {
  return (
    <span style={{
      padding: '3px 10px',
      borderRadius: '20px',
      fontSize: '0.75rem',
      fontWeight: 600,
      background: `${STATUS_COLORS[status] || '#6b7dff'}22`,
      color: STATUS_COLORS[status] || '#6b7dff',
      border: `1px solid ${STATUS_COLORS[status] || '#6b7dff'}55`,
      letterSpacing: '0.03em',
    }}>
      {status}
    </span>
  )
}

function Modal({ onClose, onAdd }) {
  const [form, setForm] = useState({
    company: '', role: '', job_description: '',
    date_applied: TODAY, status: 'Applied', notes: ''
  })
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      const job = await res.json()
      onAdd(job)
      onClose()
    } catch (err) {
      alert('Failed to add job: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ margin: 0, color: '#e0e0e0', fontSize: '1.3rem' }}>Add Application</h2>
          <button className="icon-btn" onClick={onClose} style={{ fontSize: '1.4rem', color: '#a0a0a0' }}>x</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Company Name <span style={{ color: '#ff6b6b' }}>*</span></label>
              <input name="company" value={form.company} onChange={handleChange} required placeholder="e.g. Google" />
            </div>
            <div className="form-group">
              <label>Job Title / Role <span style={{ color: '#ff6b6b' }}>*</span></label>
              <input name="role" value={form.role} onChange={handleChange} required placeholder="e.g. Software Engineer" />
            </div>
            <div className="form-group">
              <label>Date Applied <span style={{ color: '#ff6b6b' }}>*</span></label>
              <input type="date" name="date_applied" value={form.date_applied} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select name="status" value={form.status} onChange={handleChange}>
                {Object.keys(STATUS_COLORS).map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group full-width">
              <label>Job Description <span style={{ color: '#ff6b6b' }}>*</span></label>
              <textarea name="job_description" value={form.job_description} onChange={handleChange} required
                placeholder="Paste the full job description here..." rows={6} />
            </div>
            <div className="form-group full-width">
              <label>Notes <span style={{ color: '#a0a0a0', fontWeight: 400 }}>(optional)</span></label>
              <textarea name="notes" value={form.notes} onChange={handleChange}
                placeholder="Any personal notes..." rows={3} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Adding...' : 'Add Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function JobCard({ job, onUpdate, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [notes, setNotes] = useState(job.notes || '')
  const [status, setStatus] = useState(job.status)
  const [saveTimeout, setSaveTimeout] = useState(null)

  const matchScore = extractMatchScore(job.ai_analysis)

  const handleAnalyze = async (e) => {
    e.stopPropagation()
    setAnalyzing(true)
    setExpanded(true)
    try {
      const res = await fetch(`/api/jobs/${job.id}/analyze`, { method: 'POST' })
      const updated = await res.json()
      onUpdate(updated)
    } catch (err) {
      alert('Analysis failed: ' + err.message)
    } finally {
      setAnalyzing(false)
    }
  }

  const handleDelete = async (e) => {
    e.stopPropagation()
    if (!confirm(`Delete ${job.company} - ${job.role}?`)) return
    try {
      await fetch(`/api/jobs/${job.id}`, { method: 'DELETE' })
      onDelete(job.id)
    } catch (err) {
      alert('Delete failed: ' + err.message)
    }
  }

  const handleNotesChange = (e) => {
    const val = e.target.value
    setNotes(val)
    if (saveTimeout) clearTimeout(saveTimeout)
    setSaveTimeout(setTimeout(async () => {
      const res = await fetch(`/api/jobs/${job.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: val })
      })
      const updated = await res.json()
      onUpdate(updated)
    }, 800))
  }

  const handleStatusChange = async (e) => {
    const newStatus = e.target.value
    setStatus(newStatus)
    const res = await fetch(`/api/jobs/${job.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    })
    const updated = await res.json()
    onUpdate(updated)
  }

  return (
    <div className={`job-card ${expanded ? 'expanded' : ''}`}>
      <div className="job-card-header" onClick={() => setExpanded(e => !e)}>
        <div className="job-card-left">
          <div className="company-avatar">{job.company?.[0]?.toUpperCase() || '?'}</div>
          <div>
            <div style={{ fontWeight: 700, color: '#e0e0e0', fontSize: '1rem' }}>{job.company}</div>
            <div style={{ color: '#a0a0a0', fontSize: '0.875rem', marginTop: 2 }}>{job.role}</div>
          </div>
        </div>
        <div className="job-card-right">
          <StatusBadge status={status} />
          {job.date_applied && (
            <span style={{ color: '#a0a0a0', fontSize: '0.8rem' }}>
              {new Date(job.date_applied + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          )}
          {matchScore !== null && (
            <span style={{
              padding: '3px 10px',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: 700,
              background: matchScore >= 70 ? '#2ecc7122' : matchScore >= 40 ? '#f5a62322' : '#ff6b6b22',
              color: matchScore >= 70 ? '#2ecc71' : matchScore >= 40 ? '#f5a623' : '#ff6b6b',
              border: `1px solid ${matchScore >= 70 ? '#2ecc71' : matchScore >= 40 ? '#f5a623' : '#ff6b6b'}55`,
            }}>
              {matchScore}% match
            </span>
          )}
          <div style={{ display: 'flex', gap: 8 }} onClick={e => e.stopPropagation()}>
            <button className="btn-analyze" onClick={handleAnalyze} disabled={analyzing}>
              {analyzing ? 'Analyzing...' : 'AI Analyze'}
            </button>
            <button className="btn-delete" onClick={handleDelete}>Delete</button>
          </div>
          <span style={{ color: '#a0a0a0', fontSize: '1rem', transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>v</span>
        </div>
      </div>

      {expanded && (
        <div className="job-card-body">
          <div className="job-card-body-grid">
            <div>
              <div className="section-label">Job Description</div>
              <div style={{ color: '#a0a0a0', fontSize: '0.875rem', lineHeight: 1.6, whiteSpace: 'pre-wrap', maxHeight: 200, overflowY: 'auto', background: 'rgba(0,0,0,0.2)', padding: 12, borderRadius: 8 }}>
                {job.job_description || 'No description provided.'}
              </div>
            </div>
            <div>
              <div className="section-label">Status</div>
              <select value={status} onChange={handleStatusChange} className="status-select">
                {Object.keys(STATUS_COLORS).map(s => <option key={s}>{s}</option>)}
              </select>
              <div className="section-label" style={{ marginTop: 16 }}>Notes</div>
              <textarea
                value={notes}
                onChange={handleNotesChange}
                placeholder="Add notes..."
                rows={4}
                style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(107,125,255,0.2)', borderRadius: 8, color: '#e0e0e0', padding: 10, fontSize: '0.875rem', resize: 'vertical', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {(job.ai_analysis || analyzing) && (
            <div className="ai-analysis-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <span style={{ fontSize: '1.1rem' }}>*</span>
                <span style={{ fontWeight: 700, color: '#6b7dff', fontSize: '0.95rem' }}>AI Career Analysis</span>
                {analyzing && <span className="spinner" />}
              </div>
              {analyzing && !job.ai_analysis ? (
                <div style={{ color: '#a0a0a0', fontSize: '0.875rem' }}>Analyzing job description with Claude AI...</div>
              ) : (
                <div style={{ fontSize: '0.875rem' }}>
                  {formatAIAnalysis(job.ai_analysis)}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [jobs, setJobs] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/jobs')
      .then(r => r.json())
      .then(data => { setJobs(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const handleAdd = (job) => setJobs(prev => [job, ...prev])
  const handleUpdate = useCallback((updated) => {
    setJobs(prev => prev.map(j => j.id === updated.id ? updated : j))
  }, [])
  const handleDelete = useCallback((id) => {
    setJobs(prev => prev.filter(j => j.id !== id))
  }, [])

  const stats = {
    total: jobs.length,
    interviews: jobs.filter(j => j.status === 'Interview').length,
    offers: jobs.filter(j => j.status === 'Offer').length,
    avgMatch: (() => {
      const scored = jobs.map(j => extractMatchScore(j.ai_analysis)).filter(s => s !== null)
      return scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null
    })()
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div>
            <div className="logo">SmartHire</div>
            <div className="tagline">Track smarter. Apply better.</div>
          </div>
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            + Add Application
          </button>
        </div>
      </header>

      <main className="main">
        <div className="stats-bar">
          <div className="stat-card">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Applications</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: '#9b59b6' }}>{stats.interviews}</div>
            <div className="stat-label">Interviews</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: '#2ecc71' }}>{stats.offers}</div>
            <div className="stat-label">Offers</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: '#f5a623' }}>
              {stats.avgMatch !== null ? `${stats.avgMatch}%` : '--'}
            </div>
            <div className="stat-label">Avg Match Score</div>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', color: '#a0a0a0', padding: 60 }}>Loading applications...</div>
        ) : jobs.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: '3rem', marginBottom: 16, opacity: 0.4 }}>*</div>
            <div style={{ fontSize: '1.1rem', color: '#e0e0e0', marginBottom: 8 }}>No applications yet</div>
            <div style={{ color: '#a0a0a0', marginBottom: 24 }}>Start tracking your job search by adding your first application.</div>
            <button className="btn-primary" onClick={() => setShowModal(true)}>+ Add Your First Application</button>
          </div>
        ) : (
          <div className="job-list">
            {jobs.map(job => (
              <JobCard key={job.id} job={job} onUpdate={handleUpdate} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </main>

      {showModal && <Modal onClose={() => setShowModal(false)} onAdd={handleAdd} />}
    </div>
  )
}
