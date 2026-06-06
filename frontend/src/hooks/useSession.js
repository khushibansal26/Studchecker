import { useState, useEffect, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
// uuid v11 compatible — v4 named export is stable

const SESSION_KEY = 'mindmap_session'

/** Generates or retrieves a stable UUID for the browser session. */
function getOrCreateSessionId() {
  let id = localStorage.getItem('mindmap_session_id')
  if (!id) {
    id = uuidv4()
    localStorage.setItem('mindmap_session_id', id)
  }
  return id
}

/**
 * useSession — single hook for user profile access across the app.
 * Returns: { user, sessionId, isOnboarded, saveUser, clearUser }
 */
export function useSession() {
  const sessionId = getOrCreateSessionId()

  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY)
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })

  const isOnboarded = Boolean(user?.id)

  const saveUser = useCallback((userData) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(userData))
    setUser(userData)
  }, [])

  const clearUser = useCallback(() => {
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }, [])

  return { user, sessionId, isOnboarded, saveUser, clearUser }
}
