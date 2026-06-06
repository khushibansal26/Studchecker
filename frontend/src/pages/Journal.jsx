import { useState, useEffect } from 'react'
import { saveJournal, getJournalHistory } from '../api/client'

// Rotating daily prompts — index by day-of-year mod length
const PROMPTS = [
  'What went well in your studies today?',
  'What is one thing that\'s worrying you right now?',
  'What\'s one small win you achieved today?',
  'Which topic did you struggle with, and how will you tackle it tomorrow?',
  'How are you taking care of yourself during this exam prep journey?',
  'What would make tomorrow a better day?',
  'Write about a moment of calm or joy you felt today.',
  'What is one thing you\'re proud of this week?',
  'If you could change one thing about your study routine, what would it be?',
  'What does success look like to you beyond just the exam score?',
]

function getDailyPrompt() {
  const dayOfYear = Math.floor(
    (new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000
  )
  return PROMPTS[dayOfYear % PROMPTS.length]
}

const today = () => new Date().toISOString().split('T')[0]

const formatDate = (dateStr) => {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Journal({ user }) {
  const [response, setResponse] = useState('')
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const prompt = getDailyPrompt()

  useEffect(() => {
    const load = async () => {
      setFetching(true)
      try {
        const res = await getJournalHistory(user.id)
        setEntries(res.data.data || [])
      } catch (_) {}
      setFetching(false)
    }
    load()
  }, [user.id])

  const handleSave = async () => {
    if (!response.trim()) { setError('Please write something before saving.'); return }
    setLoading(true)
    setError('')
    try {
      const res = await saveJournal({
        user_id: user.id,
        date: today(),
        prompt,
        response: response.trim(),
      })
      setEntries(prev => [res.data.data, ...prev])
      setResponse('')
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (_) {
      setError('Failed to save. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reflection Journal 📖</h1>
        <p className="page-subtitle">A private space to reflect, process, and grow.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '720px' }}>

        {/* Today's prompt */}
        <div className="journal-prompt-card">
          <div className="journal-prompt-label">✨ Today's Reflection Prompt</div>
          <div className="journal-prompt-text">"{prompt}"</div>
        </div>

        {/* Write area */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text)' }}>
              Your response
            </h2>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}
            </span>
          </div>
          <textarea
            id="journal-textarea"
            className="input textarea"
            placeholder="Write freely here. No judgment, no wrong answers. This is just for you…"
            value={response}
            onChange={e => setResponse(e.target.value)}
            rows={6}
          />

          {error && (
            <p style={{ color: 'var(--mood-awful)', fontSize: '0.85rem', marginTop: '8px' }}>{error}</p>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '16px' }}>
            <button
              id="save-journal-btn"
              className="btn btn-primary"
              onClick={handleSave}
              disabled={loading || !response.trim()}
            >
              {loading ? <><span className="loading-spinner" /> Saving…</> : 'Save Entry 💾'}
            </button>
            {saved && (
              <span style={{
                color: 'var(--accent)',
                fontWeight: '600',
                fontSize: '0.88rem',
                animation: 'slideUp 0.3s ease',
              }}>
                ✓ Entry saved!
              </span>
            )}
            <span style={{ marginLeft: 'auto', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {response.length} characters
            </span>
          </div>
        </div>

        {/* Past entries */}
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--text)', marginBottom: '16px' }}>
            Past Entries
            <span style={{
              marginLeft: '10px', fontSize: '0.8rem', fontWeight: '500',
              color: 'var(--text-muted)',
            }}>
              ({entries.length} total)
            </span>
          </h2>

          {fetching ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[1, 2, 3].map(i => (
                <div key={i} className="skeleton" style={{ height: '100px' }} />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📝</div>
              <div className="empty-state-text">No journal entries yet</div>
              <div className="empty-state-sub">Write your first entry above — it only takes 2 minutes.</div>
            </div>
          ) : (
            <div className="entries-list">
              {entries.map(entry => (
                <div key={entry.id} className="journal-entry-card">
                  <div className="journal-entry-date">{formatDate(entry.date)}</div>
                  <div className="journal-entry-prompt">"{entry.prompt}"</div>
                  <div className="journal-entry-text">{entry.response}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
