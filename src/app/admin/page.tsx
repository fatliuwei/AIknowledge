'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import soundManager from '@/lib/sounds'
import AdminKnowledge from '@/components/interactive/AdminKnowledge'
import APIKeyManager from '@/components/interactive/APIKeyManager'

interface CacheItem {
  key: string
  knowledgePoint: string
  content: {
    explanation: string
    interactiveType: string
    component: string
  }
  createdAt: string
  updatedAt: string
  hitCount: number
  lastAccessedAt: string
}

interface CacheStats {
  totalItems: number
  totalHits: number
  oldestItem: string | null
  newestItem: string | null
}

interface ApiKey {
  id: string
  provider: 'claude' | 'openai' | 'other'
  name: string
  keyPreview: string
  isActive: boolean
  usageCount: number
  lastUsedAt?: string
  createdAt: string
}

interface ApiKeyStats {
  totalKeys: number
  activeKeys: number
  totalUsage: number
  byProvider: Record<string, number>
}

interface AIModel {
  id: string
  provider: 'claude' | 'openai' | 'other'
  name: string
  model: string
  keyPreview: string
  isActive: boolean
  priority: number
  maxTokens: number
  temperature: number
  createdAt: string
}

interface AIConfig {
  models: AIModel[]
  defaultProvider: 'claude' | 'openai'
  enableFallback: boolean
}

const ADMIN_AUTH_KEY = 'admin_authenticated'

export default function AdminPage() {
  // 认证状态
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [adminPassword, setAdminPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  
  // 数据状态
  const [cacheItems, setCacheItems] = useState<CacheItem[]>([])
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null)
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [apiKeyStats, setApiKeyStats] = useState<ApiKeyStats | null>(null)
  const [aiConfig, setAiConfig] = useState<AIConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'cache' | 'knowledge' | 'api-keys' | 'ai-config' | 'settings'>('cache')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false)
  const [showAddKeyModal, setShowAddKeyModal] = useState(false)
  const [showAddModelModal, setShowAddModelModal] = useState(false)
  const [newKeyProvider, setNewKeyProvider] = useState<'claude' | 'openai' | 'other'>('claude')
  const [newKeyName, setNewKeyName] = useState('')
  const [newKeyValue, setNewKeyValue] = useState('')
  const [newModelProvider, setNewModelProvider] = useState<'claude' | 'openai' | 'other'>('claude')
  const [newModelName, setNewModelName] = useState('')
  const [newModelId, setNewModelId] = useState('')
  const [newModelApiKey, setNewModelApiKey] = useState('')
  const [newModelMaxTokens, setNewModelMaxTokens] = useState(1024)
  const [newModelTemperature, setNewModelTemperature] = useState(0.7)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [showChangePassword, setShowChangePassword] = useState(false)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')

  // 加载缓存数据
  const loadCacheData = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/cache')
      const result = await response.json()
      
      if (result.success) {
        setCacheItems(result.data.items)
        setCacheStats(result.data.stats)
      }
    } catch (error) {
      console.error('加载缓存数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 加载API密钥数据
  const loadApiKeys = async () => {
    try {
      const response = await fetch('/api/admin/api-keys')
      const result = await response.json()
      
      if (result.success) {
        setApiKeys(result.data.keys)
        setApiKeyStats(result.data.stats)
      }
    } catch (error) {
      console.error('加载API密钥数据失败:', error)
    }
  }

  // 加载AI配置
  const loadAIConfig = async () => {
    try {
      const response = await fetch('/api/admin/ai-config')
      const result = await response.json()
      
      if (result.success) {
        setAiConfig(result.data)
      }
    } catch (error) {
      console.error('加载AI配置失败:', error)
    }
  }

  // 检查认证状态
  useEffect(() => {
    const authenticated = sessionStorage.getItem(ADMIN_AUTH_KEY)
    if (authenticated === 'true') {
      setIsAuthenticated(true)
    }
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      loadCacheData()
      loadApiKeys()
      loadAIConfig()
    }
  }, [isAuthenticated])

  // 删除单个缓存
  const handleDeleteCache = async (knowledgePoint: string) => {
    try {
      const response = await fetch(`/api/admin/cache?knowledgePoint=${encodeURIComponent(knowledgePoint)}`, {
        method: 'DELETE',
      })
      const result = await response.json()
      
      if (result.success) {
        soundManager.playSound('success')
        await loadCacheData()
      }
      setShowDeleteConfirm(null)
    } catch (error) {
      console.error('删除缓存失败:', error)
      soundManager.playSound('wrong')
    }
  }

  // 清空所有缓存
  const handleClearAllCache = async () => {
    try {
      const response = await fetch('/api/admin/cache', {
        method: 'DELETE',
      })
      const result = await response.json()
      
      if (result.success) {
        soundManager.playSound('success')
        await loadCacheData()
      }
      setShowClearAllConfirm(false)
    } catch (error) {
      console.error('清空缓存失败:', error)
      soundManager.playSound('wrong')
    }
  }

  // 添加API密钥
  const handleAddApiKey = async () => {
    if (!newKeyName || !newKeyValue) {
      setMessage({ type: 'error', text: '请填写所有字段' })
      return
    }

    try {
      const response = await fetch('/api/admin/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: newKeyProvider,
          name: newKeyName,
          apiKey: newKeyValue,
        }),
      })
      const result = await response.json()
      
      if (result.success) {
        soundManager.playSound('success')
        setMessage({ type: 'success', text: 'API密钥添加成功' })
        setShowAddKeyModal(false)
        setNewKeyName('')
        setNewKeyValue('')
        await loadApiKeys()
      } else {
        setMessage({ type: 'error', text: result.error })
      }
    } catch (error) {
      console.error('添加API密钥失败:', error)
      setMessage({ type: 'error', text: '添加失败' })
    }
  }

  // 切换API密钥状态
  const handleToggleApiKey = async (keyId: string, isActive: boolean) => {
    try {
      const response = await fetch('/api/admin/api-keys', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyId, isActive: !isActive }),
      })
      const result = await response.json()
      
      if (result.success) {
        soundManager.playSound('success')
        await loadApiKeys()
      }
    } catch (error) {
      console.error('更新API密钥状态失败:', error)
      soundManager.playSound('wrong')
    }
  }

  // 删除API密钥
  const handleDeleteApiKey = async (keyId: string) => {
    try {
      const response = await fetch(`/api/admin/api-keys?keyId=${keyId}`, {
        method: 'DELETE',
      })
      const result = await response.json()
      
      if (result.success) {
        soundManager.playSound('success')
        setMessage({ type: 'success', text: 'API密钥已删除' })
        await loadApiKeys()
      }
    } catch (error) {
      console.error('删除API密钥失败:', error)
      soundManager.playSound('wrong')
    }
  }

  // 管理员登录
  const handleAdminLogin = async () => {
    setAuthLoading(true)
    setAuthError('')
    
    try {
      const response = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      })
      const result = await response.json()
      
      if (result.success) {
        setIsAuthenticated(true)
        sessionStorage.setItem(ADMIN_AUTH_KEY, 'true')
        soundManager.playSound('success')
      } else {
        setAuthError(result.error || '密码错误')
        soundManager.playSound('wrong')
      }
    } catch (error) {
      setAuthError('登录失败')
      soundManager.playSound('wrong')
    } finally {
      setAuthLoading(false)
    }
  }

  // 管理员登出
  const handleAdminLogout = () => {
    setIsAuthenticated(false)
    sessionStorage.removeItem(ADMIN_AUTH_KEY)
    setAdminPassword('')
    soundManager.playSound('click')
  }

  // 修改密码
  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword) {
      setMessage({ type: 'error', text: '请填写所有字段' })
      return
    }

    try {
      const response = await fetch('/api/admin/auth', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPassword, newPassword }),
      })
      const result = await response.json()
      
      if (result.success) {
        soundManager.playSound('success')
        setMessage({ type: 'success', text: '密码修改成功' })
        setShowChangePassword(false)
        setOldPassword('')
        setNewPassword('')
      } else {
        setMessage({ type: 'error', text: result.error })
        soundManager.playSound('wrong')
      }
    } catch (error) {
      setMessage({ type: 'error', text: '修改失败' })
      soundManager.playSound('wrong')
    }
  }

  // 添加AI模型
  const handleAddAIModel = async () => {
    if (!newModelName || !newModelId || !newModelApiKey) {
      setMessage({ type: 'error', text: '请填写所有必填字段' })
      return
    }

    try {
      const response = await fetch('/api/admin/ai-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: newModelProvider,
          name: newModelName,
          model: newModelId,
          apiKey: newModelApiKey,
          maxTokens: newModelMaxTokens,
          temperature: newModelTemperature,
        }),
      })
      const result = await response.json()
      
      if (result.success) {
        soundManager.playSound('success')
        setMessage({ type: 'success', text: 'AI模型添加成功' })
        setShowAddModelModal(false)
        setNewModelName('')
        setNewModelId('')
        setNewModelApiKey('')
        await loadAIConfig()
      } else {
        setMessage({ type: 'error', text: result.error })
      }
    } catch (error) {
      setMessage({ type: 'error', text: '添加失败' })
    }
  }

  // 切换AI模型状态
  const handleToggleAIModel = async (modelId: string, isActive: boolean) => {
    try {
      const response = await fetch('/api/admin/ai-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelId, updates: { isActive: !isActive } }),
      })
      const result = await response.json()
      
      if (result.success) {
        soundManager.playSound('success')
        await loadAIConfig()
      }
    } catch (error) {
      soundManager.playSound('wrong')
    }
  }

  // 删除AI模型
  const handleDeleteAIModel = async (modelId: string) => {
    try {
      const response = await fetch(`/api/admin/ai-config?modelId=${modelId}`, {
        method: 'DELETE',
      })
      const result = await response.json()
      
      if (result.success) {
        soundManager.playSound('success')
        setMessage({ type: 'success', text: '模型已删除' })
        await loadAIConfig()
      }
    } catch (error) {
      soundManager.playSound('wrong')
    }
  }

  // 更新全局配置
  const handleUpdateGlobalConfig = async (updates: { defaultProvider?: 'claude' | 'openai'; enableFallback?: boolean }) => {
    try {
      const response = await fetch('/api/admin/ai-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ globalConfig: updates }),
      })
      const result = await response.json()
      
      if (result.success) {
        soundManager.playSound('success')
        await loadAIConfig()
      }
    } catch (error) {
      soundManager.playSound('wrong')
    }
  }

  // 格式化日期
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // 获取组件类型图标
  const getComponentIcon = (component: string) => {
    switch (component) {
      case 'Quiz':
        return '✏️'
      case 'DragDrop':
        return '🎯'
      case 'SliderInteract':
        return '🎚️'
      case 'AnimationDemo':
        return '🎬'
      case 'GeometryCanvas':
        return '📐'
      case 'VideoPlayer':
        return '📹'
      default:
        return '📚'
    }
  }

  // 未认证时显示登录页面
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-3xl flex items-center justify-center text-4xl mx-auto mb-4 shadow-xl">
              🔐
            </div>
            <h1 className="text-3xl font-bold text-white">管理员登录</h1>
            <p className="text-gray-400 mt-2">请输入管理员密码</p>
          </div>

          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 border border-white/10">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  管理员密码
                </label>
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdminLogin()}
                  placeholder="输入管理员密码"
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              {authError && (
                <div className="p-3 bg-red-500/20 text-red-300 rounded-xl text-center">
                  {authError}
                </div>
              )}

              <button
                onClick={handleAdminLogin}
                disabled={authLoading || !adminPassword}
                className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {authLoading ? '登录中...' : '登录'}
              </button>
            </div>

            <div className="mt-6 text-center">
              <a
                href="/"
                className="text-gray-400 hover:text-white transition-colors text-sm"
              >
                ← 返回首页
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* 顶部导航 */}
      <header className="bg-black/30 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center text-xl">
                ⚙️
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">后台管理</h1>
                <p className="text-sm text-gray-400">知识讲解AI应用</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleAdminLogout}
                className="px-4 py-2 bg-red-500/20 text-red-300 rounded-lg hover:bg-red-500/30 transition-colors"
              >
                退出登录
              </button>
              <a
                href="/"
                className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
              >
                ← 返回首页
              </a>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* 标签页 */}
        <div className="flex gap-2 mb-8 flex-wrap">
          {[
            { id: 'cache', label: '内容缓存', icon: '💾' },
            { id: 'knowledge', label: '知识点管理', icon: '📚' },
            { id: 'api-keys', label: 'API密钥', icon: '🔑' },
            { id: 'ai-config', label: 'AI模型配置', icon: '🤖' },
            { id: 'settings', label: '系统设置', icon: '⚙️' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as typeof activeTab)
                soundManager.playSound('click')
              }}
              className={`px-6 py-3 rounded-xl font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                  : 'bg-white/10 text-gray-300 hover:bg-white/20'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* 内容缓存标签页 */}
        {activeTab === 'cache' && (
          <div className="space-y-6">
            {/* 统计卡片 */}
            {cacheStats && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/10"
                >
                  <div className="text-3xl mb-2">📚</div>
                  <div className="text-3xl font-bold text-white">{cacheStats.totalItems}</div>
                  <div className="text-gray-400">缓存内容数</div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/10"
                >
                  <div className="text-3xl mb-2">👆</div>
                  <div className="text-3xl font-bold text-white">{cacheStats.totalHits}</div>
                  <div className="text-gray-400">总命中次数</div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/10"
                >
                  <div className="text-3xl mb-2">🆕</div>
                  <div className="text-lg font-bold text-white truncate">
                    {cacheStats.newestItem || '无'}
                  </div>
                  <div className="text-gray-400">最新缓存</div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/10"
                >
                  <div className="text-3xl mb-2">📈</div>
                  <div className="text-3xl font-bold text-white">
                    {cacheStats.totalItems > 0 ? (cacheStats.totalHits / cacheStats.totalItems).toFixed(1) : 0}
                  </div>
                  <div className="text-gray-400">平均命中次数</div>
                </motion.div>
              </div>
            )}

            {/* 操作按钮 */}
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-white">缓存内容列表</h2>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    loadCacheData()
                    soundManager.playSound('click')
                  }}
                  className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
                >
                  🔄 刷新
                </button>
                <button
                  onClick={() => setShowClearAllConfirm(true)}
                  className="px-4 py-2 bg-red-500/20 text-red-300 rounded-lg hover:bg-red-500/30 transition-colors"
                >
                  🗑️ 清空所有
                </button>
              </div>
            </div>

            {/* 缓存列表 */}
            {loading ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-4 animate-spin">⚙️</div>
                <p className="text-gray-400">加载中...</p>
              </div>
            ) : cacheItems.length === 0 ? (
              <div className="text-center py-12 bg-white/5 rounded-2xl">
                <div className="text-6xl mb-4">📭</div>
                <p className="text-gray-400">暂无缓存内容</p>
                <p className="text-sm text-gray-500 mt-2">
                  用户学习知识点后，内容会自动缓存到这里
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {cacheItems.map((item, index) => (
                  <motion.div
                    key={item.key}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/10 hover:border-purple-500/50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-2xl">
                            {getComponentIcon(item.content.component)}
                          </span>
                          <h3 className="text-xl font-bold text-white">
                            {item.knowledgePoint}
                          </h3>
                          <span className="px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-full">
                            {item.content.interactiveType}
                          </span>
                        </div>
                        <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                          {item.content.explanation}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span>创建: {formatDate(item.createdAt)}</span>
                          <span>更新: {formatDate(item.updatedAt)}</span>
                          <span>命中: {item.hitCount}次</span>
                          <span>最近访问: {formatDate(item.lastAccessedAt)}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setShowDeleteConfirm(item.knowledgePoint)}
                        className="ml-4 p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                        title="删除缓存"
                      >
                        🗑️
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 知识点管理标签页 */}
        {activeTab === 'knowledge' && (
          <AdminKnowledge />
        )}

        {/* API密钥标签页 - 三要素设计 */}
        {activeTab === 'api-keys' && (
          <APIKeyManager />
        )}

        {/* 系统设置标签页 */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <span>⚙️</span>
                <span>系统设置</span>
              </h2>
              
              <div className="space-y-6">
                {/* 缓存设置 */}
                <div className="bg-white/5 rounded-xl p-6">
                  <h3 className="text-lg font-bold text-white mb-4">缓存设置</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-white">启用内容缓存</div>
                        <div className="text-sm text-gray-400">缓存AI生成的内容，避免重复生成</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-white">缓存过期时间</div>
                        <div className="text-sm text-gray-400">超过此时间的缓存将被自动清理</div>
                      </div>
                      <select className="bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white">
                        <option value="7">7天</option>
                        <option value="30">30天</option>
                        <option value="90">90天</option>
                        <option value="never">永不过期</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 生成设置 */}
                <div className="bg-white/5 rounded-xl p-6">
                  <h3 className="text-lg font-bold text-white mb-4">生成设置</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-white">优先使用缓存</div>
                        <div className="text-sm text-gray-400">有缓存时直接返回，不重新生成</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-white">默认AI模型</div>
                        <div className="text-sm text-gray-400">选择默认使用的AI模型</div>
                      </div>
                      <select className="bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white">
                        <option value="claude">Claude (推荐)</option>
                        <option value="openai">OpenAI GPT</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 保存按钮 */}
                <button className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:opacity-90 transition-all">
                  💾 保存设置
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 删除确认弹窗 */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-slate-800 rounded-2xl p-6 max-w-md w-full"
            >
              <h3 className="text-xl font-bold text-white mb-4">确认删除</h3>
              <p className="text-gray-400 mb-6">
                确定要删除「{showDeleteConfirm}」的缓存吗？删除后下次访问将重新生成。
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(null)}
                  className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={() => handleDeleteCache(showDeleteConfirm)}
                  className="flex-1 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors"
                >
                  确认删除
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 清空所有确认弹窗 */}
      <AnimatePresence>
        {showClearAllConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-slate-800 rounded-2xl p-6 max-w-md w-full"
            >
              <h3 className="text-xl font-bold text-white mb-4">⚠️ 确认清空所有缓存</h3>
              <p className="text-gray-400 mb-6">
                此操作将删除所有缓存内容（共 {cacheStats?.totalItems || 0} 条），此操作不可撤销！
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowClearAllConfirm(false)}
                  className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleClearAllCache}
                  className="flex-1 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors"
                >
                  确认清空
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 添加API密钥弹窗 */}
      <AnimatePresence>
        {showAddKeyModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-slate-800 rounded-2xl p-6 max-w-md w-full"
            >
              <h3 className="text-xl font-bold text-white mb-6">添加API密钥</h3>
              
              <div className="space-y-4">
                {/* 提供商选择 */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    提供商
                  </label>
                  <select
                    value={newKeyProvider}
                    onChange={(e) => setNewKeyProvider(e.target.value as typeof newKeyProvider)}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white"
                  >
                    <option value="claude">Claude (Anthropic)</option>
                    <option value="openai">OpenAI</option>
                    <option value="other">其他</option>
                  </select>
                </div>

                {/* 名称 */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    名称
                  </label>
                  <input
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="例如：主密钥、备用密钥"
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-500"
                  />
                </div>

                {/* API密钥 */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    API密钥
                  </label>
                  <input
                    type="password"
                    value={newKeyValue}
                    onChange={(e) => setNewKeyValue(e.target.value)}
                    placeholder="输入API密钥"
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-500"
                  />
                </div>

                {/* 消息提示 */}
                {message.text && (
                  <div className={`p-3 rounded-lg text-center ${
                    message.type === 'success'
                      ? 'bg-green-500/20 text-green-300'
                      : 'bg-red-500/20 text-red-300'
                  }`}>
                    {message.text}
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowAddKeyModal(false)
                    setMessage({ type: '', text: '' })
                    soundManager.playSound('click')
                  }}
                  className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleAddApiKey}
                  className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:opacity-90 transition-colors"
                >
                  添加
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}