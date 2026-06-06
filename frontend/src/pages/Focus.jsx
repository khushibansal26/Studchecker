import { useState, useEffect, useRef } from 'react'
import { Play, Pause, RotateCcw, ShieldCheck, Sparkles, Star, Award, Hourglass, HelpCircle, HeartPulse, RefreshCw } from 'lucide-react'
import BreathingExercise from '../components/BreathingExercise'

const STUDY_TIME = 25 * 60 // 25 minutes in seconds
const BREAK_TIME = 5 * 60  // 5 minutes in seconds

export default function Focus({ user }) {
  const [timeLeft, setTimeLeft] = useState(STUDY_TIME)
  const [duration, setDuration] = useState(STUDY_TIME)
  const [isActive, setIsActive] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  
  // Guided breathing modal state
  const [breathingOpen, setBreathingOpen] = useState(false)
  
  // Focus rating modal state
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [tempRating, setTempRating] = useState(5)
  
  // Ambient Sound States
  const [ambientSound, setAmbientSound] = useState('None') // 'None', 'Brownian Noise', 'Deep Space'

  // Persistent Stats State
  const [stats, setStats] = useState(() => {
    const saved = localStorage.getItem(`focus_stats_${user.id}`)
    return saved ? JSON.parse(saved) : {
      completedSessions: 0,
      totalSeconds: 0,
      ratings: []
    }
  })

  const timerRef = useRef(null)
  const ambientSourceRef = useRef(null)
  const audioCtxRef = useRef(null)

  // Save stats to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(`focus_stats_${user.id}`, JSON.stringify(stats))
  }, [stats, user.id])

  // Play synthetically generated chime/bell
  const playChime = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      
      osc.type = 'sine'
      // Gentle ascending sound
      osc.frequency.setValueAtTime(523.25, ctx.currentTime) // C5
      osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.15) // G5
      
      gain.gain.setValueAtTime(0.3, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8)
      
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.8)
    } catch (_) {}
  }

  // Synthesize background focus sound
  const startAmbient = (type) => {
    stopAmbient()
    if (type === 'None') return

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      const ctx = new AudioCtx()
      audioCtxRef.current = ctx

      const bufferSize = 2 * ctx.sampleRate
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const output = noiseBuffer.getChannelData(0)
      
      let lastOut = 0.0
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1
        if (type === 'Brownian Noise') {
          // Brownian noise filter approximation
          output[i] = (lastOut + (0.02 * white)) / 1.02
          lastOut = output[i]
          output[i] *= 3.5 // Boost volume slightly
        } else if (type === 'Deep Space') {
          // Low resonant filter (space rumble)
          output[i] = (lastOut + (0.05 * white)) / 1.05
          lastOut = output[i]
          output[i] *= 2.5
        }
      }

      const source = ctx.createBufferSource()
      source.buffer = noiseBuffer
      source.loop = true
      ambientSourceRef.current = source

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = type === 'Brownian Noise' ? 300 : 180

      const gain = ctx.createGain()
      gain.gain.value = 0.12 // Keep it soft in the background

      source.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)

      source.start(0)
    } catch (_) {}
  }

  const stopAmbient = () => {
    if (ambientSourceRef.current) {
      try { ambientSourceRef.current.stop() } catch (_) {}
      ambientSourceRef.current = null
    }
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close() } catch (_) {}
      audioCtxRef.current = null
    }
  }

  useEffect(() => {
    if (isActive) {
      startAmbient(ambientSound)
    } else {
      stopAmbient()
    }
    return () => stopAmbient()
  }, [isActive, ambientSound])

  // Timer loop
  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current)
            setIsActive(false)
            playChime()
            
            if (!isBreak) {
              // Completed Study Session
              setStats((s) => ({
                ...s,
                completedSessions: s.completedSessions + 1,
                totalSeconds: s.totalSeconds + STUDY_TIME,
              }))
              setShowRatingModal(true)
            } else {
              // Completed Break Session
              setTimeLeft(STUDY_TIME)
              setDuration(STUDY_TIME)
              setIsBreak(false)
            }
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      clearInterval(timerRef.current)
    }

    return () => clearInterval(timerRef.current)
  }, [isActive, isBreak])

  // Handle star rating submission
  const handleRateSession = () => {
    setStats((s) => ({
      ...s,
      ratings: [...s.ratings, tempRating],
    }))
    setShowRatingModal(false)
    
    // Automatically transition to break mode after rating
    setIsBreak(true)
    setTimeLeft(BREAK_TIME)
    setDuration(BREAK_TIME)
  }

  // Format time display
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60)
    const rem = secs % 60
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`
  }

  // Ring progress calculation
  const radius = 110
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (timeLeft / duration) * circumference

  // Reset focus statistics
  const handleResetStats = () => {
    if (window.confirm("Are you sure you want to clear your study focus stats?")) {
      setStats({
        completedSessions: 0,
        totalSeconds: 0,
        ratings: []
      })
    }
  }

  const averageRating = stats.ratings.length > 0
    ? (stats.ratings.reduce((a, b) => a + b, 0) / stats.ratings.length).toFixed(1)
    : 'N/A'

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mindful Focus Timer ⏱️</h1>
        <p className="page-subtitle">Pomodoro-style timer combined with mindful breathing breaks.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '32px', alignItems: 'start', flexWrap: 'wrap' }}>
        
        {/* Timer Card */}
        <div className="card timer-container">
          <span className={`badge ${isBreak ? 'badge-accent' : 'badge-primary'}`} style={{ marginBottom: '16px' }}>
            {isBreak ? '☕ Mindful Break Mode' : '📝 Focus/Study Mode'}
          </span>

          <div className="timer-circle-wrapper">
            <svg className="timer-svg">
              <circle className="timer-svg-bg" cx="130" cy="130" r={radius} />
              <circle
                className={`timer-svg-progress ${isBreak ? 'break-mode' : ''}`}
                cx="130"
                cy="130"
                r={radius}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>
            <div className="timer-text-content">
              <div className="timer-time">{formatTime(timeLeft)}</div>
              <div className="timer-label">{isBreak ? 'Take a Breath' : 'Stay Focused'}</div>
            </div>
          </div>

          {/* Core Controls */}
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
            <button
              onClick={() => setIsActive(!isActive)}
              className={`btn ${isActive ? 'btn-ghost' : 'btn-primary'}`}
              style={{ padding: '12px 28px', minWidth: '120px' }}
            >
              {isActive ? <><Pause size={16} /> Pause</> : <><Play size={16} /> Start</>}
            </button>
            <button
              onClick={() => {
                setIsActive(false)
                setTimeLeft(isBreak ? BREAK_TIME : STUDY_TIME)
              }}
              className="btn btn-ghost"
              title="Reset Timer"
            >
              <RotateCcw size={16} />
            </button>
          </div>

          {/* Sound Selector */}
          <div style={{ marginTop: '24px', textAlign: 'center', width: '100%' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              🔊 Focus Ambient Sound
            </div>
            <div className="ambient-selector">
              {['None', 'Brownian Noise', 'Deep Space'].map((sound) => (
                <button
                  key={sound}
                  className={`ambient-btn ${ambientSound === sound ? 'active' : ''}`}
                  onClick={() => {
                    setAmbientSound(sound)
                    if (isActive) {
                      startAmbient(sound)
                    }
                  }}
                >
                  {sound}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Info & Stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Active break advice */}
          {isBreak && (
            <div className="card" style={{ background: 'linear-gradient(135deg, var(--accent-lighter) 0%, var(--secondary-lighter) 100%)', border: '1.5px solid var(--accent-light)' }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <span style={{ fontSize: '1.8rem' }}>🧘‍♂️</span>
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--text)' }}>Time for a Mindful Break!</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px', marginBottom: '16px', lineHeight: '1.5' }}>
                    Give your brain a breather. Spend just 1 minute doing a box breathing exercise to completely clear stress.
                  </p>
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ background: 'linear-gradient(135deg, var(--accent) 0%, var(--primary) 100%)' }}
                    onClick={() => setBreathingOpen(true)}
                  >
                    Start Breathing Exercise ✨
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Stats Summary Card */}
          <div className="card">
            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--text)', marginBottom: '16px' }}>Focus Summary</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}><Award size={16} /> Completed Sessions</span>
                <span style={{ fontWeight: '700', fontSize: '0.95rem' }}>{stats.completedSessions}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}><Hourglass size={16} /> Total Focused Time</span>
                <span style={{ fontWeight: '700', fontSize: '0.95rem' }}>{Math.round(stats.totalSeconds / 60)} mins</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}><Star size={16} /> Avg Focus Score</span>
                <span style={{ fontWeight: '700', fontSize: '0.95rem', color: '#D97706' }}>{averageRating} {averageRating !== 'N/A' && '★'}</span>
              </div>
            </div>

            {(stats.completedSessions > 0 || stats.totalSeconds > 0) && (
              <button
                className="btn btn-ghost btn-sm btn-full"
                style={{ marginTop: '20px', color: 'var(--mood-awful)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                onClick={handleResetStats}
              >
                Clear stats
              </button>
            )}
          </div>

          {/* Guidelines Card */}
          <div className="card" style={{ background: 'var(--bg-alt)' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text)', marginBottom: '8px' }}>💡 How to use Pomodoro effectively</h3>
            <ul style={{ paddingLeft: '16px', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li><strong>Focus solely on your goal:</strong> Keep syllabus notes or practice papers open, and put away your phone.</li>
              <li><strong>Take breaks seriously:</strong> Stand up, stretch, and try our Box Breathing exercise. Do not scroll social media.</li>
              <li><strong>Maintain rhythm:</strong> Study with the ambient noise to filter out distractions in your study room.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Guided Breathing Modal */}
      {breathingOpen && (
        <BreathingExercise
          onClose={() => setBreathingOpen(false)}
          onComplete={() => {
            setBreathingOpen(false)
            alert("Great job! Your breathing exercise is complete. 🌟")
          }}
        />
      )}

      {/* Post Session Focus Rating Modal */}
      {showRatingModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div style={{ fontSize: '3rem', marginBottom: '8px' }}>🎯</div>
            <h2 className="modal-title">Session Complete!</h2>
            <p className="modal-message">
              Excellent job focusing, {user.name.split(' ')[0]}! Rate your focus level during this session:
            </p>

            <div className="rating-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setTempRating(star)}
                  className={`star-btn ${tempRating >= star ? 'active' : ''}`}
                >
                  <Star size={36} fill={tempRating >= star ? '#FBBF24' : 'none'} />
                </button>
              ))}
            </div>

            <button
              onClick={handleRateSession}
              className="btn btn-primary btn-full"
            >
              Submit & Start Break ☕
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
