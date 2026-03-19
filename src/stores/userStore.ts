/**
 * 用户状态管理（客户端）
 * 使用 Zustand 管理用户登录状态
 */

import { create } from 'zustand'

// 用户公开信息
export interface UserPublic {
  id: string
  email: string
  username: string
  avatar?: string
  grade?: string
  createdAt: string
  learningStats: {
    totalTopics: number
    totalTime: number
    completedSteps: number
    correctAnswers: number
    totalAnswers: number
  }
}

// 用户状态
interface UserState {
  user: UserPublic | null
  isLoggedIn: boolean
  isLoading: boolean
  isHydrated: boolean
  
  // 操作
  setUser: (user: UserPublic | null) => void
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (email: string, username: string, password: string, grade?: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  updateProfile: (updates: { username?: string; grade?: string; avatar?: string }) => Promise<{ success: boolean; error?: string }>
  refreshProfile: () => Promise<void>
  hydrate: () => void
}

// 从localStorage加载用户数据
function loadUserFromStorage(): UserPublic | null {
  if (typeof window === 'undefined') return null
  try {
    const saved = localStorage.getItem('user-storage')
    if (saved) {
      const data = JSON.parse(saved)
      return data.user || null
    }
  } catch (e) {
    console.error('加载用户数据失败:', e)
  }
  return null
}

// 保存用户数据到localStorage
function saveUserToStorage(user: UserPublic | null) {
  if (typeof window === 'undefined') return
  try {
    if (user) {
      localStorage.setItem('user-storage', JSON.stringify({ user, isLoggedIn: true }))
    } else {
      localStorage.removeItem('user-storage')
    }
  } catch (e) {
    console.error('保存用户数据失败:', e)
  }
}

export const useUserStore = create<UserState>()((set, get) => ({
  user: null,
  isLoggedIn: false,
  isLoading: false,
  isHydrated: false,

  setUser: (user) => {
    set({ user, isLoggedIn: !!user })
    saveUserToStorage(user)
  },

  hydrate: () => {
    const user = loadUserFromStorage()
    set({ user, isLoggedIn: !!user, isHydrated: true })
  },

  login: async (email, password) => {
    set({ isLoading: true })
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      
      const result = await response.json()
      
      if (result.success) {
        set({ user: result.user, isLoggedIn: true, isLoading: false })
        saveUserToStorage(result.user)
        return { success: true }
      } else {
        set({ isLoading: false })
        return { success: false, error: result.error }
      }
    } catch (error) {
      set({ isLoading: false })
      return { success: false, error: '登录失败，请稍后重试' }
    }
  },

  register: async (email, username, password, grade) => {
    set({ isLoading: true })
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, username, password, grade }),
      })
      
      const result = await response.json()
      
      if (result.success) {
        set({ user: result.user, isLoggedIn: true, isLoading: false })
        saveUserToStorage(result.user)
        return { success: true }
      } else {
        set({ isLoading: false })
        return { success: false, error: result.error }
      }
    } catch (error) {
      set({ isLoading: false })
      return { success: false, error: '注册失败，请稍后重试' }
    }
  },

  logout: () => {
    set({ user: null, isLoggedIn: false })
    saveUserToStorage(null)
  },

  updateProfile: async (updates) => {
    const { user } = get()
    if (!user) {
      return { success: false, error: '未登录' }
    }

    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, ...updates }),
      })
      
      const result = await response.json()
      
      if (result.success) {
        set({ user: result.user })
        saveUserToStorage(result.user)
        return { success: true }
      } else {
        return { success: false, error: result.error }
      }
    } catch (error) {
      return { success: false, error: '更新失败' }
    }
  },

  refreshProfile: async () => {
    const { user } = get()
    if (!user) return

    try {
      const response = await fetch(`/api/auth/profile?userId=${user.id}`)
      const result = await response.json()
      
      if (result.success) {
        set({ user: result.user })
        saveUserToStorage(result.user)
      }
    } catch (error) {
      console.error('刷新用户信息失败:', error)
    }
  },
}))