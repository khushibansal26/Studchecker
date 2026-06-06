import { useState } from 'react'
import { logMood, getCheckinMessage } from '../api/client'

const MOODS = [
  { emoji: '😊', label: 'Happy', score: 9 },
  { emoji: '🙂', label: 'Good', score: 7 },
  { emoji: '😐', label: 'Okay', score: 5 },
  { emoji: '😰', label: 'Anxious', score: 4 },
  { emoji: '😤', label: 'Frustrated', score: 3 },
  { emoji: '😞', label: 'Low', score: 2 },
]

const TRIGGERS = [
  'Syllabus pressure',
  'Mock test result',
  'Comparison with peers',
  'Sleep issues',
  'Family expectations',
  'Self-doubt',
  'Lack of time',
  'Health concerns',
]

const today = () => new Date().toISOString().split('T')[0]

export default function MoodCheckin({ user }) {
  const [selectedMood, setSelectedMood] = useState(null)
  const [score, setScore] = useState(5)
  const [selectedTriggers, setSelectedTriggers] = useState([])
  const [freetext, setFreetext] = useState('')
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState(null) // { emoji, aiMessage }
  const [error, setError] = useState('')

  const toggleTrigger = (t) =>
    setSelectedTriggers(prev =>
      prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]
    )

  const handleSubmit = async () => {
    if (!selectedMood) { setError('Please select how you feel first.'); return }
    setLoading(true)
    setError('')
    try {
      const moodPayload = {
        user_id: user.id,
        date: today(),
        emoji: selectedMood.emoji,
        score,
        triggers: selectedTriggers,
        freetext: freetext.trim() || null,
      }
      await logMood(moodPayload)

      // Get AI checkin message (non-blocking fallback if fails)
      let aiMessage = `Great job checking in today, ${user.name.split(' ')[0]}! Every check-in is a step towards better self-awareness. 💙`
      try {
        const res = await getCheckinMessage({
          user_id: user.id,
          score,
          emoji: selectedMood.emoji,
          exam_type: user.exam_type,
          name: user.name,
        })
        aiMessage = res.data.data
      } catch (_) {}

      setModal({ emoji: selectedMood.emoji, aiMessage })
    } catch (e) {
      setError('Failed to save. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setSelectedMood(null)
    setScore(5)
    setSelectedTriggers([])
    setFreetext('')
    setModal(null)
    setError('')
  }

  const getScoreColor = (s) => {
    if (s >= 8) return 'var(--mood-great)'
    if (s >= 6) return 'var(--mood-good)'
    if (s >= 4) return 'var(--mood-okay)'
    if (s >= 2) return 'var(--mood-bad)'
    return 'var(--mood-awful)'
  }

  const getScoreLabel = (s) => {
    if (s >= 9) return 'Feeling amazing! 🌟'
    if (s >= 7) return 'Doing well 😊'
    if (s >= 5) return 'Getting through it 😐'
    if (s >= 3) return 'Struggling a bit 😰'
    return 'Having a tough day 😞'
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">How are you feeling today? 💭</h1>
        <p className="page-subtitle">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '680px' }}>

        {/* Emoji Picker */}
        <div className="card">
          <h2 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '16px', color: 'var(--text)' }}>
            Select your mood
          </h2>
          <div className="emoji-grid">
            {MOODS.map(mood => (
              <button
                key={mood.emoji}
                id={`mood-${mood.label.toLowerCase()}`}
                className={`emoji-btn ${selectedMood?.emoji === mood.emoji ? 'selected' : ''}`}
                onClick={() => { setSelectedMood(mood); setScore(mood.score); }}
              >
                {mood.emoji}
                <span className="emoji-label">{mood.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Stress Slider */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text)' }}>
              Stress intensity
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="checkin-score-display" style={{ fontSize: '2rem', color: getScoreColor(score) }}>
                {score}
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>/10</span>
            </div>
          </div>
          <div className="slider-wrapper">
            <input
              id="stress-slider"
              type="range"
              className="range-slider"
              min={1}
              max={10}
              value={score}
              onChange={e => setScore(Number(e.target.value))}
            />
            <div className="slider-labels">
              <span>😌 Calm</span>
              <span>{getScoreLabel(score)}</span>
              <span>😤 Very stressed</span>
            </div>
          </div>
        </div>

        {/* Trigger Tags */}
        <div className="card">
          <h2 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '6px', color: 'var(--text)' }}>
            What's stressing you? (select all that apply)
          </h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
            Identifying triggers is the first step to managing them.
          </p>
          <div className="tags-grid">
            {TRIGGERS.map(trigger => (
              <button
                key={trigger}
                id={`trigger-${trigger.replace(/\s+/g, '-').toLowerCase()}`}
                className={`tag-btn ${selectedTriggers.includes(trigger) ? 'selected' : ''}`}
                onClick={() => toggleTrigger(trigger)}
              >
                {trigger}
              </button>
            ))}
          </div>
        </div>

        {/* Freetext */}
        <div className="card">
          <h2 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '6px', color: 'var(--text)' }}>
            Anything on your mind?
          </h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
            This is your safe space. Write freely — it stays private.
          </p>
          <textarea
            id="mood-freetext"
            className="input textarea"
            placeholder="How are you really feeling today? What happened? What's on your mind?"
            value={freetext}
            onChange={e => setFreetext(e.target.value)}
            rows={4}
          />
        </div>

        {error && (
          <p style={{ color: 'var(--mood-awful)', fontSize: '0.9rem', textAlign: 'center' }}>{error}</p>
        )}

        <button
          id="submit-mood-btn"
          className="btn btn-primary btn-full btn-lg"
          onClick={handleSubmit}
          disabled={loading || !selectedMood}
        >
          {loading ? (
            <><span className="loading-spinner" /> Saving…</>
          ) : 'Save Check-in ✨'}
        </button>
      </div>

      {/* Success Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-emoji">{modal.emoji}</div>
            <h2 className="modal-title">Check-in saved! 🎉</h2>
            <p className="modal-message">{modal.aiMessage}</p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button className="btn btn-ghost" onClick={handleReset}>Log Another</button>
              <button id="modal-done-btn" className="btn btn-primary" onClick={() => setModal(null)}>
                Done ✓
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
