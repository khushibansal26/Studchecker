import { useState, useEffect } from 'react'
import { getDashboard } from '../api/client'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'

const BURNOUT_COLORS = { Low: 'badge-low', Medium: 'badge-medium', High: 'badge-high' }
const BURNOUT_ICONS = { Low: '🟢', Medium: '🟡', High: '🔴' }

const DAYS_OPTIONS = [7, 14, 30]

const TRIGGER_COLORS = [
  '#7C3AED', '#0EA5E9', '#10B981', '#FBBF24', '#F97316', '#EF4444',
]

function CustomTooltipMood({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'white', border: '1px solid var(--border-light)',
      borderRadius: '10px', padding: '12px 16px', boxShadow: 'var(--shadow)',
    }}>
      <p style={{ fontWeight: '700', fontSize: '0.85rem', marginBottom: '4px' }}>{label}</p>
      <p style={{ color: 'var(--primary)', fontWeight: '600' }}>
        {payload[0].value}/10 — {payload[0].payload.emoji}
      </p>
    </div>
  )
}

const formatDate = (dateStr) => {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export default function Dashboard({ user }) {
  const [days, setDays] = useState(7)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async (d) => {
    setLoading(true)
    try {
      const res = await getDashboard(user.id, d)
      setData(res.data.data)
    } catch (_) {}
    setLoading(false)
  }

  useEffect(() => { load(days) }, [days, user.id])

  const moodTrend = (data?.mood_trend || []).map(entry => ({
    date: formatDate(entry.date),
    score: entry.score,
    emoji: entry.emoji,
  }))

  const triggerData = data?.trigger_frequency || []

  // Weekly day summary for the heatmap
  const today = new Date()
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today)
    d.setDate(today.getDate() - 6 + i)
    const dateStr = d.toISOString().split('T')[0]
    const entry = data?.mood_trend?.find(e => e.date === dateStr)
    return {
      day: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      dateStr,
      entry,
    }
  })

  const getMoodBg = (score) => {
    if (!score) return 'var(--border-light)'
    if (score >= 8) return 'var(--mood-great)'
    if (score >= 6) return '#6EE7B7'
    if (score >= 4) return '#FBBF24'
    if (score >= 2) return '#F97316'
    return '#EF4444'
  }

  // Days since exam countdown
  const daysToExam = user.exam_date
    ? Math.ceil((new Date(user.exam_date) - new Date()) / 86400000)
    : null

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Your Wellness Dashboard 📊</h1>
          <p className="page-subtitle">
            Hey {user.name.split(' ')[0]}! Here's how you've been doing lately.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {DAYS_OPTIONS.map(d => (
            <button
              key={d}
              id={`days-filter-${d}`}
              className={`btn btn-sm ${days === d ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setDays(d)}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: '120px' }} />)}
        </div>
      ) : !data || data.total_entries === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📈</div>
          <div className="empty-state-text">No data yet</div>
          <div className="empty-state-sub">Complete your first mood check-in to see your dashboard!</div>
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon stat-icon-purple">🔥</div>
              <div className="stat-value">{data.streak}</div>
              <div className="stat-label">Day Streak</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon stat-icon-green">💚</div>
              <div className="stat-value">{data.weekly_avg || '–'}</div>
              <div className="stat-label">Weekly Avg Mood</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon stat-icon-blue">📝</div>
              <div className="stat-value">{data.total_entries}</div>
              <div className="stat-label">Total Check-ins</div>
            </div>

            {daysToExam !== null && (
              <div className="stat-card">
                <div className="stat-icon stat-icon-yellow">⏳</div>
                <div className="stat-value" style={{ fontSize: daysToExam > 99 ? '1.5rem' : '2rem' }}>
                  {daysToExam > 0 ? daysToExam : 0}
                </div>
                <div className="stat-label">Days to {user.exam_type}</div>
              </div>
            )}
          </div>

          {/* Burnout badge + weekly heatmap */}
          <div className="grid-2" style={{ marginBottom: '24px' }}>
            <div className="card">
              <h3 className="chart-title">Burnout Risk</h3>
              <p className="chart-subtitle">Based on your recent mood patterns</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ fontSize: '3rem' }}>{BURNOUT_ICONS[data.burnout_risk]}</div>
                <div>
                  <span className={`badge ${BURNOUT_COLORS[data.burnout_risk]}`} style={{ fontSize: '0.9rem', padding: '6px 16px' }}>
                    {data.burnout_risk} Risk
                  </span>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '8px', lineHeight: '1.5' }}>
                    {data.burnout_risk === 'High'
                      ? 'You\'ve had 3+ tough days in a row. Please rest and consider talking to someone. 💙'
                      : data.burnout_risk === 'Medium'
                      ? 'A couple of rough days — that\'s normal. Keep checking in and use the AI support panel.'
                      : 'You\'re managing well! Keep up your wellness routine and stay consistent.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 className="chart-title">This Week</h3>
              <p className="chart-subtitle">Daily mood heatmap</p>
              <div className="week-summary">
                {weekDays.map(({ day, entry }) => (
                  <div
                    key={day}
                    className="day-dot has-entry"
                    style={{ background: getMoodBg(entry?.score) }}
                    title={entry ? `${day}: ${entry.score}/10 ${entry.emoji}` : `${day}: No entry`}
                  >
                    <span className="dot-day">{day}</span>
                    <span className="dot-emoji">{entry ? entry.emoji : '–'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="charts-grid">
            {/* Mood trend line chart */}
            <div className="card">
              <h3 className="chart-title">Mood Trend</h3>
              <p className="chart-subtitle">Your mood score over the last {days} days</p>
              {moodTrend.length < 2 ? (
                <div className="empty-state" style={{ padding: '30px 0' }}>
                  <div style={{ fontSize: '1.5rem' }}>📉</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Log at least 2 moods to see your trend
                  </div>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={moodTrend} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <Tooltip content={<CustomTooltipMood />} />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="var(--primary)"
                      strokeWidth={2.5}
                      dot={{ fill: 'var(--primary)', r: 4, strokeWidth: 0 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Trigger frequency bar chart */}
            <div className="card">
              <h3 className="chart-title">Top Stress Triggers</h3>
              <p className="chart-subtitle">Most frequent stressors this period</p>
              {triggerData.length === 0 ? (
                <div className="empty-state" style={{ padding: '30px 0' }}>
                  <div style={{ fontSize: '1.5rem' }}>📊</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    No trigger data yet — tag your stressors when checking in
                  </div>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart
                    data={triggerData}
                    layout="vertical"
                    margin={{ top: 5, right: 10, left: 8, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <YAxis
                      type="category"
                      dataKey="trigger"
                      tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                      width={110}
                    />
                    <Tooltip
                      formatter={(val) => [`${val} times`, 'Occurrences']}
                      contentStyle={{ borderRadius: '10px', border: '1px solid var(--border-light)' }}
                    />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      {triggerData.map((_, i) => (
                        <Cell key={i} fill={TRIGGER_COLORS[i % TRIGGER_COLORS.length]} fillOpacity={0.85} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Weekly wellness summary */}
          <div className="card" style={{ background: 'linear-gradient(135deg, var(--primary-lighter) 0%, var(--secondary-lighter) 100%)' }}>
            <h3 className="chart-title">Weekly Wellness Summary</h3>
            <div style={{ display: 'flex', gap: '24px', marginTop: '16px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '4px' }}>
                  Average Score
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--primary)' }}>
                  {data.weekly_avg}/10
                </div>
              </div>
              <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '24px' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '4px' }}>
                  Top Trigger
                </div>
                <div style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text)' }}>
                  {triggerData[0]?.trigger || 'None logged yet'}
                </div>
              </div>
              <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '24px' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '4px' }}>
                  Wellbeing Status
                </div>
                <span className={`badge ${BURNOUT_COLORS[data.burnout_risk]}`}>
                  {data.burnout_risk === 'Low' ? '✓ On Track' : data.burnout_risk === 'Medium' ? '⚠ Watch Out' : '🚨 Need Rest'}
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
