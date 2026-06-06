/** Single Axios instance — base URL is /api (proxied by Vite to FastAPI). */
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

// ── Users ─────────────────────────────────────────────────────
export const createUser = (data) => api.post('/users', data)
export const getUser = (sessionId) => api.get(`/users/${sessionId}`)

// ── Mood ──────────────────────────────────────────────────────
export const logMood = (data) => api.post('/mood', data)
export const getMoodHistory = (userId, days = 30) =>
  api.get(`/mood/history/${userId}`, { params: { days } })

// ── Journal ───────────────────────────────────────────────────
export const saveJournal = (data) => api.post('/journal', data)
export const getJournalHistory = (userId, limit = 20) =>
  api.get(`/journal/history/${userId}`, { params: { limit } })

// ── Dashboard ─────────────────────────────────────────────────
export const getDashboard = (userId, days = 30) =>
  api.get(`/dashboard/summary/${userId}`, { params: { days } })

// ── AI ────────────────────────────────────────────────────────
export const getAISupport = (data) => api.post('/ai/support', data)
export const getCheckinMessage = (data) => api.post('/ai/checkin-message', data)

export default api
