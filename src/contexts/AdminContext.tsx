'use client'

import { createContext, useContext, useState, useEffect } from 'react'

interface AdminContextType {
  isAdmin: boolean
  adminToken: string
  loginAsAdmin: (password: string) => Promise<boolean>
  logoutAdmin: () => void
}

const AdminContext = createContext<AdminContextType | undefined>(undefined)

const STORAGE_KEY = 'emmanuelos-admin'
const TOKEN_KEY = 'emmanuelos-admin-token'

export function AdminProvider({ children }: { children: React.ReactNode }) {
  // Initialize state based on localStorage availability (SSR-safe)
  const [isAdmin, setIsAdmin] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(STORAGE_KEY) === 'true'
    }
    return false
  })

  const [adminToken, setAdminToken] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(TOKEN_KEY) || ''
    }
    return ''
  })

  useEffect(() => {
    // Only run on client side and only if not already initialized
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored === 'true') {
        setIsAdmin(true)
      }
    }
  }, [])

  const loginAsAdmin = async (password: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (!res.ok) return false
      const { token } = await res.json()
      if (!token) return false
      setIsAdmin(true)
      setAdminToken(token)
      localStorage.setItem(STORAGE_KEY, 'true')
      localStorage.setItem(TOKEN_KEY, token)
      return true
    } catch {
      return false
    }
  }

  const logoutAdmin = () => {
    setIsAdmin(false)
    setAdminToken('')
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(TOKEN_KEY)
  }

  return (
    <AdminContext.Provider value={{
      isAdmin,
      adminToken,
      loginAsAdmin,
      logoutAdmin
    }}>
      {children}
    </AdminContext.Provider>
  )
}

export function useAdmin() {
  const context = useContext(AdminContext)
  if (context === undefined) {
    throw new Error('useAdmin must be used within an AdminProvider')
  }
  return context
}
