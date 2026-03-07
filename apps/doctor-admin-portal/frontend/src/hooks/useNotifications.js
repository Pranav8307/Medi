import { useState, useEffect, useCallback } from 'react'
import { doctorAPI, adminAPI } from '../services/api'

export function useNotifications() {
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Get user role from localStorage
  const getUserRole = useCallback(() => {
    try {
      const explicitRole = String(localStorage.getItem('userRole') || '').toLowerCase()
      if (explicitRole === 'admin' || explicitRole === 'doctor') return explicitRole

      const rawUser = localStorage.getItem('user')
      if (rawUser) {
        const parsed = JSON.parse(rawUser)
        const roleFromUser = String(parsed?.role || '').toLowerCase()
        if (roleFromUser === 'admin' || roleFromUser === 'doctor') return roleFromUser
      }

      return 'doctor'
    } catch {
      return 'doctor'
    }
  }, [])

  // Get the appropriate API based on user role
  const getAPI = useCallback(() => {
    const userRole = getUserRole()
    return userRole === 'admin' ? adminAPI : doctorAPI
  }, [getUserRole])

  // Fetch unread notifications count
  const fetchUnreadCount = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const api = getAPI()
      
      // Get unread count using the efficient API
      const response = await api.getUnreadCount()
      setUnreadCount(response?.data?.count || 0)
    } catch (err) {
      console.error('Error fetching unread notifications count:', err)
      setError(err)
      setUnreadCount(0)
    } finally {
      setLoading(false)
    }
  }, [getAPI])

  // Mark notification as read and update count
  const markAsRead = useCallback(async (notificationId) => {
    try {
      const api = getAPI()
      await api.markNotificationRead(notificationId)
      // Refresh count after marking as read
      await fetchUnreadCount()
    } catch (err) {
      console.error('Error marking notification as read:', err)
      throw err
    }
  }, [getAPI, fetchUnreadCount])

  // Refresh the unread count
  const refreshCount = useCallback(() => {
    fetchUnreadCount()
  }, [fetchUnreadCount])

  // Initial load
  useEffect(() => {
    fetchUnreadCount()

    const onFocus = () => fetchUnreadCount()
    const onVisibilityChange = () => {
      if (!document.hidden) fetchUnreadCount()
    }
    const onManualRefresh = () => fetchUnreadCount()

    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('notifications:refresh', onManualRefresh)

    // Refresh every second for near-real-time badge updates.
    const interval = setInterval(fetchUnreadCount, 1000)
    
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('notifications:refresh', onManualRefresh)
    }
  }, [fetchUnreadCount])

  return {
    unreadCount,
    loading,
    error,
    refreshCount,
    markAsRead,
  }
}