'use client'

/**
 * Shared notification store.
 *
 * Before this store existed, the navbar bell and the dashboard sidebar each
 * polled `/api/notifications` every 20 seconds, so an open dashboard produced
 * several identical serverless invocations per minute. This module keeps one
 * polling loop, pauses it while the tab is hidden, and shares the result with
 * every subscriber.
 */

export interface AppNotification {
  id: string
  type: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
  course: { id: string; title: string; slug: string } | null
}

interface NotificationState {
  notifications: AppNotification[]
  unreadCount: number
  loaded: boolean
}

const POLL_INTERVAL_MS = 60_000
const MIN_REFRESH_MS = 10_000

let state: NotificationState = { notifications: [], unreadCount: 0, loaded: false }
const subscribers = new Set<() => void>()

let pollTimer: ReturnType<typeof setInterval> | null = null
let activeConsumers = 0
let inFlight: Promise<void> | null = null
let lastFetchedAt = 0

function emit() {
  subscribers.forEach((listener) => listener())
}

function update(partial: Partial<NotificationState>) {
  state = { ...state, ...partial }
  emit()
}

async function fetchNotifications(force = false) {
  const now = Date.now()
  if (!force && now - lastFetchedAt < MIN_REFRESH_MS) return
  if (inFlight) return inFlight

  inFlight = (async () => {
    try {
      const res = await fetch('/api/notifications?limit=10', { cache: 'no-store' })
      if (!res.ok) return
      const data = await res.json()
      lastFetchedAt = Date.now()
      update({
        notifications: data.notifications || [],
        unreadCount: data.unreadCount || 0,
        loaded: true,
      })
    } catch {
      /* silent: polling should never disrupt the UI */
    } finally {
      inFlight = null
    }
  })()

  return inFlight
}

function onVisibilityChange() {
  if (!document.hidden) void fetchNotifications()
}

function startPolling() {
  if (pollTimer) return
  void fetchNotifications(true)
  pollTimer = setInterval(() => {
    if (document.hidden) return
    void fetchNotifications()
  }, POLL_INTERVAL_MS)
  document.addEventListener('visibilitychange', onVisibilityChange)
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  document.removeEventListener('visibilitychange', onVisibilityChange)
}

/** Register a subscriber without starting network activity. */
export function subscribeNotifications(listener: () => void) {
  subscribers.add(listener)
  return () => {
    subscribers.delete(listener)
  }
}

export function getNotificationsState() {
  return state
}

/**
 * Start polling while at least one authenticated consumer is mounted.
 * Returns a cleanup function; polling stops when the last consumer leaves.
 */
export function activateNotifications() {
  activeConsumers += 1
  startPolling()
  return () => {
    activeConsumers = Math.max(0, activeConsumers - 1)
    if (activeConsumers === 0) stopPolling()
  }
}

export function refreshNotifications() {
  return fetchNotifications(true)
}

export async function markAllNotificationsRead() {
  await fetch('/api/notifications', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ markAllRead: true }),
  })
  lastFetchedAt = Date.now()
  update({
    notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
    unreadCount: 0,
  })
}

export async function markNotificationRead(id: string) {
  await fetch('/api/notifications', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
  lastFetchedAt = Date.now()
  const target = state.notifications.find((n) => n.id === id)
  update({
    notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    unreadCount: target && !target.isRead ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
  })
}
