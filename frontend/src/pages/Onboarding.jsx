import { useState } from 'react'
import { createUser } from '../api/client'

const EXAM_TYPES = ['NEET', 'JEE', 'CUET', 'CAT', 'GATE', 'UPSC', 'Board Exam']

const EXAM_ICONS = {
  NEET: '🧬', JEE: '⚛️', CUET: '📚', CAT: '💼',
  GATE: '🔧', UPSC: '🏛️', 'Board Exam': '📝',
}

export default function Onboarding({ sessionId, onComplete }) {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({ name: '', exam_type: '', exam_date: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.exam_type) return
    setLoading(true)
    setError('')
    try {
      const res = await createUser({
        session_id: sessionId,
        name: form.name.trim(),
        exam_type: form.exam_type,
        exam_date: form.exam_date || null,
      })
      onComplete(res.data.data)
    } catch (e) {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="onboarding-bg">
      <div className="onboarding-card">
        {step === 1 && (
          <div style={{ animation: 'slideUp 0.4s ease' }}>
            <div className="onboarding-emoji">🧠</div>
            <h1 className="onboarding-title">Welcome to MindMap</h1>
            <p className="onboarding-subtitle">
              Your personal wellness companion for the exam journey ahead.
              Let's set you up in 30 seconds.
            </p>

            <div className="form-grid">
              <div className="field-group">
                <label className="label" htmlFor="name-input">What's your name? 👋</label>
                <input
                  id="name-input"
                  className="input"
                  type="text"
                  placeholder="e.g. Priya, Arjun..."
                  value={form.name}
                  onChange={e => update('name', e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && form.name.trim() && setStep(2)}
                />
              </div>
              <button
                id="onboarding-next-btn"
                className="btn btn-primary btn-full btn-lg"
                onClick={() => form.name.trim() && setStep(2)}
                disabled={!form.name.trim()}
              >
                Continue →
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ animation: 'slideUp 0.4s ease' }}>
            <div className="onboarding-emoji">🎯</div>
            <h1 className="onboarding-title">Which exam, {form.name.split(' ')[0]}?</h1>
            <p className="onboarding-subtitle">
              This helps us personalise your wellness tips and study advice.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '24px' }}>
              {EXAM_TYPES.map(exam => (
                <button
                  key={exam}
                  id={`exam-${exam.replace(/\s+/g, '-').toLowerCase()}`}
                  onClick={() => update('exam_type', exam)}
                  style={{
                    padding: '14px 12px',
                    borderRadius: '12px',
                    border: `2px solid ${form.exam_type === exam ? 'var(--primary)' : 'var(--border)'}`,
                    background: form.exam_type === exam ? 'var(--primary-lighter)' : 'var(--card)',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '0.9rem',
                    color: form.exam_type === exam ? 'var(--primary)' : 'var(--text-muted)',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>{EXAM_ICONS[exam]}</span> {exam}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn btn-ghost" onClick={() => setStep(1)}>← Back</button>
              <button
                id="onboarding-exam-next"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => form.exam_type && setStep(3)}
                disabled={!form.exam_type}
              >
                Continue →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ animation: 'slideUp 0.4s ease' }}>
            <div className="onboarding-emoji">📅</div>
            <h1 className="onboarding-title">When's your exam?</h1>
            <p className="onboarding-subtitle">
              Optional — helps us show you a countdown and personalise reminders.
            </p>

            <div className="form-grid">
              <div className="field-group">
                <label className="label" htmlFor="exam-date">Exam Date (optional)</label>
                <input
                  id="exam-date"
                  className="input"
                  type="date"
                  value={form.exam_date}
                  onChange={e => update('exam_date', e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              {error && (
                <p style={{ color: 'var(--mood-awful)', fontSize: '0.85rem' }}>{error}</p>
              )}

              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-ghost" onClick={() => setStep(2)}>← Back</button>
                <button
                  id="onboarding-finish-btn"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={handleSubmit}
                  disabled={loading}
                >
                  {loading ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="loading-spinner" />  Setting up…
                    </span>
                  ) : "Let's Begin! 🚀"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step indicator */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '28px' }}>
          {[1, 2, 3].map(s => (
            <div
              key={s}
              style={{
                width: s === step ? '24px' : '8px',
                height: '8px',
                borderRadius: '100px',
                background: s === step ? 'var(--primary)' : 'var(--border)',
                transition: 'all 0.3s ease',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
