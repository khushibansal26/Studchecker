import { useState, useEffect } from 'react'
import { X, Sparkles } from 'lucide-react'

const PHASES = {
  INHALING: { name: 'inhale', text: 'Inhale...', color: 'var(--primary-light)' },
  HOLD_IN: { name: 'hold-in', text: 'Hold...', color: 'var(--secondary)' },
  EXHALING: { name: 'exhale', text: 'Exhale...', color: 'var(--primary-dark)' },
  HOLD_OUT: { name: 'hold-out', text: 'Hold...', color: 'var(--accent)' },
}

export default function BreathingExercise({ onClose, onComplete }) {
  const [phase, setPhase] = useState(PHASES.INHALING)
  const [timeLeft, setTimeLeft] = useState(4) // 4 seconds per phase
  const [cycleCount, setCycleCount] = useState(1)
  const maxCycles = 4 // ~1 minute session

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Transition to next phase
          setPhase((currentPhase) => {
            if (currentPhase.name === 'inhale') return PHASES.HOLD_IN
            if (currentPhase.name === 'hold-in') return PHASES.EXHALING
            if (currentPhase.name === 'exhale') return PHASES.HOLD_OUT
            
            // Finished a full cycle
            setCycleCount((c) => {
              if (c >= maxCycles) {
                clearInterval(timer)
                if (onComplete) onComplete()
                return c
              }
              return c + 1
            })
            return PHASES.INHALING
          })
          return 4
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [onComplete])

  const progressPercentage = ((cycleCount - 1) * 4 + (4 - timeLeft) + (
    phase.name === 'inhale' ? 0 : phase.name === 'hold-in' ? 1 : phase.name === 'exhale' ? 2 : 3
  )) / (maxCycles * 4) * 100

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card breathing-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span className="badge badge-primary" style={{ display: 'inline-flex', gap: '4px' }}>
            <Sparkles size={12} /> Guided Mindfulness
          </span>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
          >
            <X size={20} />
          </button>
        </div>

        <h2 className="modal-title" style={{ marginBottom: '4px' }}>Box Breathing Break 🧘‍♂️</h2>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Calm your nervous system and restore focus.
        </p>

        {/* Visual Breathing Circle */}
        <div className="breathing-visual-container">
          <div className="breathing-ring-outer" />
          <div className={`breathing-circle-bubble ${phase.name}`}>
            <span className="breathing-instruction-text">{phase.text}</span>
          </div>
        </div>

        {/* Countdown */}
        <div className="breathing-countdown">{timeLeft}s</div>

        <div style={{ marginTop: '16px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Cycle {cycleCount} of {maxCycles}
        </div>

        {/* Progress Bar */}
        <div style={{
          width: '100%',
          height: '6px',
          background: 'var(--border-light)',
          borderRadius: '100px',
          overflow: 'hidden',
          marginTop: '12px',
          marginBottom: '24px',
        }}>
          <div style={{
            width: `${progressPercentage}%`,
            height: '100%',
            background: 'linear-gradient(to right, var(--primary), var(--secondary))',
            transition: 'width 1s linear',
          }} />
        </div>

        <button className="btn btn-ghost btn-full" onClick={onClose}>
          End Session
        </button>
      </div>
    </div>
  )
}
