import React, { createContext, useContext, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

export interface AuthUser {
  id: string
  fullName: string
  email: string
  role: string
}

interface StoredAccount {
  id: string
  fullName: string
  email: string
  password: string
  role: string
}

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<boolean>
  register: (
    fullName: string,
    email: string,
    password: string,
    role?: string
  ) => Promise<boolean>
  loginAsDemo: () => void
  logout: () => Promise<void>
}

const SESSION_KEY = 'ghost_admin_session'
const ACCOUNTS_KEY = 'ghost_admin_accounts'

const DEFAULT_DEMO_USER: AuthUser = {
  id: 'admin-1',
  fullName: 'Super Admin',
  email: 'admin@ghostcouriers.com',
  role: 'SUPER ADMIN',
}

const AuthContext = createContext<AuthContextValue | null>(null)

function getStoredAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    return raw ? (JSON.parse(raw) as StoredAccount[]) : []
  } catch {
    return []
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY)
      return saved ? (JSON.parse(saved) as AuthUser) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        const u = data.session.user
        setUser({
          id: u.id,
          fullName:
            (u.user_metadata?.full_name as string) ||
            u.email?.split('@')[0] ||
            'Admin',
          email: u.email ?? 'admin@ghostcouriers.com',
          role: ((u.user_metadata?.role as string) || 'ADMIN').toUpperCase(),
        })
      }
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const u = session.user
        setUser({
          id: u.id,
          fullName:
            (u.user_metadata?.full_name as string) ||
            u.email?.split('@')[0] ||
            'Admin',
          email: u.email ?? 'admin@ghostcouriers.com',
          role: ((u.user_metadata?.role as string) || 'ADMIN').toUpperCase(),
        })
      } else {
        setUser(null)
      }
    })

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  const login = async (email: string, password: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !password) {
      toast.error('Please enter your email and password')
      return false
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      })
      if (error) {
        toast.error(error.message)
        return false
      }
      toast.success('Signed in to Ghost Couriers Dispatch')
      return true
    }

    // Demo / local auth check
    if (cleanEmail === 'admin@ghostcouriers.com' && password.length >= 4) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(DEFAULT_DEMO_USER))
      setUser(DEFAULT_DEMO_USER)
      toast.success('Welcome back, Super Admin!')
      return true
    }

    const accounts = getStoredAccounts()
    const match = accounts.find(
      (a) => a.email.toLowerCase() === cleanEmail && a.password === password
    )
    if (!match) {
      toast.error('Invalid email or password', {
        description: 'Use your registered credentials or click Quick Demo Admin Sign-In',
      })
      return false
    }

    const authUser: AuthUser = {
      id: match.id,
      fullName: match.fullName,
      email: match.email,
      role: match.role.toUpperCase(),
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(authUser))
    setUser(authUser)
    toast.success(`Welcome back, ${authUser.fullName}!`)
    return true
  }

  const register = async (
    fullName: string,
    email: string,
    password: string,
    role = 'DISPATCH ADMIN'
  ): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase()
    if (!fullName.trim() || !cleanEmail || password.length < 6) {
      toast.error('Please provide name, valid email, and 6+ character password')
      return false
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: fullName.trim(), role },
        },
      })
      if (error) {
        toast.error(error.message)
        return false
      }
      if (data.user && !data.session) {
        toast.success('Account created! Check your email to confirm before signing in.')
        return true
      }
      toast.success(`Welcome to Ghost Couriers, ${fullName.trim()}!`)
      return true
    }

    const accounts = getStoredAccounts()
    if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
      toast.error('An account with this email already exists')
      return false
    }

    const newAccount: StoredAccount = {
      id: `usr-${Date.now()}`,
      fullName: fullName.trim(),
      email: cleanEmail,
      password,
      role: role.toUpperCase(),
    }
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, newAccount]))

    const authUser: AuthUser = {
      id: newAccount.id,
      fullName: newAccount.fullName,
      email: newAccount.email,
      role: newAccount.role,
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(authUser))
    setUser(authUser)
    toast.success(`Account created for ${authUser.fullName}`)
    return true
  }

  const loginAsDemo = () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(DEFAULT_DEMO_USER))
    setUser(DEFAULT_DEMO_USER)
    toast.success('Signed in as Super Admin (Demo)')
  }

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut()
    }
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
    toast.info('You have been logged out')
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, loginAsDemo, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
