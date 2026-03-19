'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface APIKey {
  id: string
  name: string
  model: string
  baseUrl: string
  keyPreview: string
  isActive: boolean
  usageCount: number
  lastUsedAt?: string
  createdAt: string
}

interface APIKeyStats {
  totalKeys: number
  activeKeys: number
  totalUsage: number
}

export default function APIKeyManager() {
  const [keys, setKeys] = useState<APIKey[]>([])
  const [stats, setStats] = useState<APIKeyStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  
  // 添加表单
  const [form, setForm] = useState({
    name: '',
    model: '',
    baseUrl: '',
    apiKey: ''
  })

  // 加载数据
  const loadData = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/admin/ai-config')
      const result = await response.json()
      
      if (result.success) {
        setKeys(result.data.keys)
        setStats(result.data.stats)
      }
    } catch (error) {
      console.error('加载失败:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // 添加密钥
  const handleAdd = async () => {
    if (!form.name || !form.model || !form.baseUrl || !form.apiKey) {
      setMessage({ type: 'error', text: '请填写完整的三要素信息' })
      return
    }

    try {
      const response = await fetch('/api/admin/ai-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      
      const result = await response.json()
      
      if (result.success) {
        setMessage({ type: 'success', text: '添加成功' })
        setShowAddModal(false)
        setForm({ name: '', model: '', baseUrl: '', apiKey: '' })
        loadData()
      } else {
        setMessage({ type: 'error', text: result.error })
      }
    } catch (error) {
      setMessage({ type: 'error', text: '添加失败' })
    }
  }

  // 切换启用状态
  const handleToggle = async (keyId: string, isActive: boolean) => {
    try {
      const response = await fetch('/api/admin/ai-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyId, isActive: !isActive })
      })
      
      const result = await response.json()
      if (result.success) {
        loadData()
      }
    } catch (error) {
      console.error('操作失败:', error)
    }
  }

  // 删除密钥
  const handleDelete = async (keyId: string) => {
    if (!confirm('确定要删除这个密钥吗？')) return
    
    try {
      const response = await fetch(`/api/admin/ai-config?keyId=${keyId}`, {
        method: 'DELETE'
      })
      
      const result = await response.json()
      if (result.success) {
        setMessage({ type: 'success', text: '删除成功' })
        loadData()
      }
    } catch (error) {
      setMessage({ type: 'error', text: '删除失败' })
    }
  }

  // 格式化日期
  const formatDate = (dateString?: string) => {
    if (!dateString) return '未使用'
    return new Date(dateString).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="space-y-6">
      {/* 统计卡片 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white/10 rounded-2xl p-6 border border-white/10">
            <div className="text-3xl font-bold text-white">{stats.totalKeys}</div>
            <div className="text-gray-400">总密钥数</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-6 border border-white/10">
            <div className="text-3xl font-bold text-green-400">{stats.activeKeys}</div>
            <div className="text-gray-400">活跃密钥</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-6 border border-white/10">
            <div className="text-3xl font-bold text-blue-400">{stats.totalUsage}</div>
            <div className="text-gray-400">总使用次数</div>
          </div>
        </div>
      )}

      {/* 操作按钮 */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">AI密钥管理</h2>
        <div className="flex gap-3">
          <button
            onClick={loadData}
            className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20"
          >
            🔄 刷新
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:opacity-90"
          >
            + 添加密钥
          </button>
        </div>
      </div>

      {/* 密钥列表 */}
      {loading ? (
        <div className="text-center py-12">
          <div className="text-4xl animate-spin">⚙️</div>
          <p className="text-gray-400 mt-4">加载中...</p>
        </div>
      ) : keys.length === 0 ? (
        <div className="text-center py-12 bg-white/5 rounded-2xl">
          <div className="text-6xl mb-4">🔑</div>
          <p className="text-gray-400">暂无AI密钥</p>
          <p className="text-sm text-gray-500 mt-2">点击上方"添加密钥"按钮配置AI服务</p>
        </div>
      ) : (
        <div className="space-y-4">
          {keys.map((key, index) => (
            <motion.div
              key={key.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white/10 rounded-2xl p-6 border border-white/10"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <h3 className="text-xl font-bold text-white">{key.name}</h3>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      key.isActive
                        ? 'bg-green-500/20 text-green-300'
                        : 'bg-gray-500/20 text-gray-400'
                    }`}>
                      {key.isActive ? '已启用' : '已禁用'}
                    </span>
                  </div>
                  
                  {/* 三要素信息 */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="bg-white/5 rounded-lg p-3">
                      <div className="text-gray-500 text-xs mb-1">模型名称</div>
                      <div className="text-white font-mono">{key.model}</div>
                    </div>
                    <div className="bg-white/5 rounded-lg p-3">
                      <div className="text-gray-500 text-xs mb-1">访问地址</div>
                      <div className="text-white font-mono truncate">{key.baseUrl}</div>
                    </div>
                    <div className="bg-white/5 rounded-lg p-3">
                      <div className="text-gray-500 text-xs mb-1">API密钥</div>
                      <div className="text-white font-mono">{key.keyPreview}</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                    <span>使用 {key.usageCount} 次</span>
                    <span>最近: {formatDate(key.lastUsedAt)}</span>
                  </div>
                </div>
                
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => handleToggle(key.id, key.isActive)}
                    className={`px-3 py-1 rounded-lg text-sm ${
                      key.isActive
                        ? 'bg-yellow-500/20 text-yellow-300'
                        : 'bg-green-500/20 text-green-300'
                    }`}
                  >
                    {key.isActive ? '禁用' : '启用'}
                  </button>
                  <button
                    onClick={() => handleDelete(key.id)}
                    className="px-3 py-1 bg-red-500/20 text-red-300 rounded-lg text-sm"
                  >
                    删除
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* 消息提示 */}
      {message.text && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-xl text-center ${
            message.type === 'success' ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'
          }`}
        >
          {message.text}
        </motion.div>
      )}

      {/* 添加弹窗 */}
      <AnimatePresence>
        {showAddModal && (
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
              className="bg-slate-800 rounded-2xl p-6 max-w-lg w-full"
            >
              <h3 className="text-xl font-bold text-white mb-6">添加AI密钥</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    显示名称
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="如：Claude API、主密钥"
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    模型名称 <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    placeholder="如：claude-3-5-sonnet-20241022"
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    访问地址 <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.baseUrl}
                    onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                    placeholder="如：https://api.anthropic.com"
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    API密钥 <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="password"
                    value={form.apiKey}
                    onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                    placeholder="输入API密钥"
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-500"
                  />
                </div>

                {message.text && message.type === 'error' && (
                  <div className="p-3 bg-red-500/20 text-red-300 rounded-lg text-sm text-center">
                    {message.text}
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowAddModal(false)
                    setMessage({ type: '', text: '' })
                  }}
                  className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20"
                >
                  取消
                </button>
                <button
                  onClick={handleAdd}
                  className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:opacity-90"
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
