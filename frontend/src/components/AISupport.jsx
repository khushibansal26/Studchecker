import { useState } from 'react'
import { getAISupport } from '../api/client'
import { X, RefreshCw, Wind, BookOpen, Sparkles, Bot } from 'lucide-react'

export default function AISupport({ user }) {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchSupport = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await getAISupport({
        user_id: user.id,
        current_triggers: [],
      })
      setData(res.data.data)
    } catch (_) {
      setError('Could not reach AI. Check your API key or try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleOpen = () => {
    setOpen(true)
    if (!data && !loading) fetchSupport()
  }

  return (
    <div className="ai-fab">
      {/* Floating button */}
      {!open && (
        <button
          id="ai-support-fab"
          className="ai-fab-btn"
          onClick={handleOpen}
          title="Get AI Wellness Support"
        >
          <Bot size={26} />
        </button>
      )}

      {/* Panel */}
      {open && (
        <div className="ai-panel">
          {/* Header */}
          <div className="ai-panel-header">
            <div>
              <div className="ai-panel-title">🤖 AI Wellness Support</div>
              <div className="ai-panel-subtitle">Powered by Grok · Personalised for {user.name.split(' ')[0]}</div>
            </div>
            <button
              id="ai-panel-close"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
              onClick={() => setOpen(false)}
            >
              <X size={18} />
            </button>
          </div>

          {/* Content */}
          {loading && (
            <div style={{ padding: '40px', textAlign: 'center' }}>
              <div className="loading-spinner" style={{ width: '28px', height: '28px', margin: '0 auto 12px' }} />
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Grok is crafting your personalised advice…
              </p>
            </div>
          )}

          {error && !loading && (
            <div style={{ padding: '24px', textAlign: 'center' }}>
              <p style={{ color: 'var(--mood-awful)', fontSize: '0.85rem', marginBottom: '12px' }}>{error}</p>
              <button id="ai-retry-btn" className="btn btn-secondary btn-sm" onClick={fetchSupport}>
                Retry
              </button>
            </div>
          )}

          {data && !loading && (
            <>
              <div className="ai-tip-section">
                <div className="ai-tip-label">
                  <Sparkles size={12} /> Motivational Message
                </div>
                <div className="ai-tip-text">{data.motivational_message}</div>
              </div>

              <div className="ai-tip-section">
                <div className="ai-tip-label">
                  <Wind size={12} /> Breathing Tip
                </div>
                <div className="ai-tip-text">{data.breathing_tip}</div>
              </div>

              <div className="ai-tip-section" style={{ borderBottom: 'none' }}>
                <div className="ai-tip-label">
                  <BookOpen size={12} /> Study Tip for {user.exam_type}
                </div>
                <div className="ai-tip-text">{data.study_tip}</div>
              </div>

              <div style={{ padding: '12px 20px' }}>
                <button
                  id="ai-refresh-btn"
                  className="btn btn-secondary btn-sm btn-full"
                  onClick={fetchSupport}
                  disabled={loading}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  <RefreshCw size={14} /> Get New Tips
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
