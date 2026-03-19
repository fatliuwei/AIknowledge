'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { GRADES, SUBJECTS, KnowledgePoint, PendingKnowledgePoint } from '@/types/knowledgePoint'

interface KnowledgeStats {
  total: number
  published: number
  draft: number
  pendingReview: number
  byGrade: Record<string, number>
  bySubject: Record<string, number>
}

export default function AdminKnowledge() {
  const [activeTab, setActiveTab] = useState<'list' | 'generate' | 'review'>('list')
  const [points, setPoints] = useState<KnowledgePoint[]>([])
  const [pending, setPending] = useState<PendingKnowledgePoint[]>([])
  const [stats, setStats] = useState<KnowledgeStats | null>(null)
  const [loading, setLoading] = useState(true)
  
  // 筛选条件
  const [filterGrade, setFilterGrade] = useState('')
  const [filterSubject, setFilterSubject] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [searchKeyword, setSearchKeyword] = useState('')
  
  // 生成表单
  const [generateForm, setGenerateForm] = useState({
    knowledgePoint: '',
    grade: '小学三年级',
    subject: '数学'
  })
  const [generating, setGenerating] = useState(false)
  const [generateResult, setGenerateResult] = useState<any>(null)
  
  // 审核预览
  const [previewItem, setPreviewItem] = useState<PendingKnowledgePoint | null>(null)
  
  // 消息
  const [message, setMessage] = useState({ type: '', text: '' })

  // 加载数据
  const loadData = async () => {
    setLoading(true)
    try {
      // 获取知识点列表
      let url = '/api/admin/knowledge?'
      if (filterGrade) url += `grade=${filterGrade}&`
      if (filterSubject) url += `subject=${filterSubject}&`
      if (filterStatus) url += `status=${filterStatus}&`
      if (searchKeyword) url += `keyword=${searchKeyword}&`
      
      const pointsRes = await fetch(url)
      const pointsData = await pointsRes.json()
      if (pointsData.success) {
        setPoints(pointsData.data)
      }
      
      // 获取统计数据
      const statsRes = await fetch('/api/admin/knowledge?action=stats')
      const statsData = await statsRes.json()
      if (statsData.success) {
        setStats(statsData.data)
      }
      
      // 获取待审核
      const pendingRes = await fetch('/api/admin/knowledge?action=pending')
      const pendingData = await pendingRes.json()
      if (pendingData.success) {
        setPending(pendingData.data)
      }
    } catch (error) {
      console.error('加载数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 初始化数据
  const initData = async () => {
    try {
      await fetch('/api/admin/knowledge?action=init')
      loadData()
    } catch (error) {
      console.error('初始化失败:', error)
    }
  }

  useEffect(() => {
    initData()
  }, [])

  useEffect(() => {
    loadData()
  }, [filterGrade, filterSubject, filterStatus, searchKeyword])

  // 生成知识点
  const handleGenerate = async () => {
    if (!generateForm.knowledgePoint) {
      setMessage({ type: 'error', text: '请输入知识点' })
      return
    }
    
    setGenerating(true)
    setGenerateResult(null)
    setMessage({ type: '', text: '' })
    
    try {
      const response = await fetch('/api/admin/knowledge/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(generateForm)
      })
      
      const result = await response.json()
      
      if (result.success) {
        setMessage({ type: 'success', text: '生成成功！请前往"待审核"查看' })
        setGenerateResult(result.data)
        setGenerateForm({ knowledgePoint: '', grade: '小学三年级', subject: '数学' })
        loadData()
      } else {
        setMessage({ type: 'error', text: result.error })
      }
    } catch (error) {
      setMessage({ type: 'error', text: '生成失败' })
    } finally {
      setGenerating(false)
    }
  }

  // 审核通过
  const handleApprove = async (pendingId: string) => {
    try {
      const response = await fetch('/api/admin/knowledge/review', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingId, action: 'approve' })
      })
      const result = await response.json()
      if (result.success) {
        setMessage({ type: 'success', text: '审核通过' })
        loadData()
        setPreviewItem(null)
      }
    } catch (error) {
      setMessage({ type: 'error', text: '操作失败' })
    }
  }

  // 审核拒绝
  const handleReject = async (pendingId: string) => {
    try {
      const response = await fetch('/api/admin/knowledge/review', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingId, action: 'reject' })
      })
      const result = await response.json()
      if (result.success) {
        setMessage({ type: 'success', text: '已拒绝' })
        loadData()
        setPreviewItem(null)
      }
    } catch (error) {
      setMessage({ type: 'error', text: '操作失败' })
    }
  }

  // 删除知识点
  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个知识点吗？')) return
    
    try {
      const response = await fetch(`/api/admin/knowledge?id=${id}`, { method: 'DELETE' })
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
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // 标签页
  const tabs = [
    { id: 'list', label: '知识点列表', icon: '📚' },
    { id: 'generate', label: 'AI生成', icon: '✨' },
    { id: 'review', label: '待审核', icon: '📋', badge: pending.filter(p => p.status === 'pending').length },
  ]

  return (
    <div className="space-y-6">
      {/* 标签页 */}
      <div className="flex gap-2 flex-wrap">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`px-6 py-3 rounded-xl font-medium transition-all flex items-center gap-2 ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                : 'bg-white/10 text-gray-300 hover:bg-white/20'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
            {tab.badge && tab.badge > 0 && (
              <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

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

      {/* 知识点列表 */}
      {activeTab === 'list' && (
        <div className="space-y-6">
          {/* 统计卡片 */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                <div className="text-2xl font-bold text-white">{stats.total}</div>
                <div className="text-gray-400 text-sm">总知识点</div>
              </div>
              <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                <div className="text-2xl font-bold text-green-400">{stats.published}</div>
                <div className="text-gray-400 text-sm">已发布</div>
              </div>
              <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                <div className="text-2xl font-bold text-yellow-400">{stats.draft}</div>
                <div className="text-gray-400 text-sm">草稿</div>
              </div>
              <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                <div className="text-2xl font-bold text-orange-400">{stats.pendingReview}</div>
                <div className="text-gray-400 text-sm">待审核</div>
              </div>
            </div>
          )}

          {/* 筛选 */}
          <div className="flex flex-wrap gap-4 items-center">
            <select
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              className="bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:border-purple-500 focus:outline-none"
            >
              <option value="" className="bg-slate-800 text-white">全部年级</option>
              {GRADES.map(g => (
                <option key={g} value={g} className="bg-slate-800 text-white">{g}</option>
              ))}
            </select>
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:border-purple-500 focus:outline-none"
            >
              <option value="" className="bg-slate-800 text-white">全部学科</option>
              {SUBJECTS.map(s => (
                <option key={s} value={s} className="bg-slate-800 text-white">{s}</option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:border-purple-500 focus:outline-none"
            >
              <option value="" className="bg-slate-800 text-white">全部状态</option>
              <option value="published" className="bg-slate-800 text-white">已发布</option>
              <option value="draft" className="bg-slate-800 text-white">草稿</option>
            </select>
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="搜索知识点..."
              className="bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-gray-500 flex-1 min-w-[200px]"
            />
            <button
              onClick={loadData}
              className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20"
            >
              🔄 刷新
            </button>
          </div>

          {/* 列表 */}
          {loading ? (
            <div className="text-center py-12">
              <div className="text-4xl animate-spin">⚙️</div>
              <p className="text-gray-400 mt-4">加载中...</p>
            </div>
          ) : points.length === 0 ? (
            <div className="text-center py-12 bg-white/5 rounded-2xl">
              <div className="text-6xl mb-4">📚</div>
              <p className="text-gray-400">暂无知识点</p>
              <p className="text-sm text-gray-500 mt-2">请先使用AI生成或手动添加知识点</p>
            </div>
          ) : (
            <div className="space-y-4">
              {points.map((point, index) => (
                <motion.div
                  key={point.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white/10 rounded-2xl p-6 border border-white/10"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-bold text-white">{point.name}</h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          point.status === 'published' 
                            ? 'bg-green-500/20 text-green-300' 
                            : 'bg-yellow-500/20 text-yellow-300'
                        }`}>
                          {point.status === 'published' ? '已发布' : '草稿'}
                        </span>
                        <span className="px-2 py-1 bg-blue-500/20 text-blue-300 text-xs rounded-full">
                          {point.grade}
                        </span>
                        <span className="px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-full">
                          {point.subject}
                        </span>
                      </div>
                      <p className="text-gray-400 text-sm line-clamp-2 mb-2">
                        {point.skeleton?.definition}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span>难度: {point.difficulty}/5</span>
                        <span>创建: {formatDate(point.createdAt)}</span>
                        <span>更新: {formatDate(point.updatedAt)}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => handleDelete(point.id)}
                        className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg"
                        title="删除"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* AI生成 */}
      {activeTab === 'generate' && (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white/10 rounded-2xl p-8 border border-white/10">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <span>✨</span>
              <span>AI生成知识点</span>
            </h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  年级
                </label>
                <select
                  value={generateForm.grade}
                  onChange={(e) => setGenerateForm({ ...generateForm, grade: e.target.value })}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none"
                >
                  {GRADES.map(g => (
                    <option key={g} value={g} className="bg-slate-800 text-white">{g}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  学科
                </label>
                <select
                  value={generateForm.subject}
                  onChange={(e) => setGenerateForm({ ...generateForm, subject: e.target.value })}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white focus:border-purple-500 focus:outline-none"
                >
                  {SUBJECTS.map(s => (
                    <option key={s} value={s} className="bg-slate-800 text-white">{s}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  知识点描述
                </label>
                <textarea
                  value={generateForm.knowledgePoint}
                  onChange={(e) => setGenerateForm({ ...generateForm, knowledgePoint: e.target.value })}
                  placeholder="例如：圆的面积公式、二氧化锰、辛亥革命..."
                  rows={4}
                  className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 resize-none"
                />
              </div>
              
              <button
                onClick={handleGenerate}
                disabled={generating || !generateForm.knowledgePoint}
                className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:opacity-90 transition-all disabled:opacity-50"
              >
                {generating ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="animate-spin">⚙️</span>
                    正在生成...
                  </span>
                ) : (
                  '✨ 开始生成'
                )}
              </button>
              
              <p className="text-gray-500 text-sm text-center">
                AI将根据描述生成完整的五步学习内容，生成后需要审核才能发布
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 待审核 */}
      {activeTab === 'review' && (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <span>📋</span>
            <span>待审核内容</span>
            <span className="text-orange-400 text-lg">
              ({pending.filter(p => p.status === 'pending').length})
            </span>
          </h2>
          
          {pending.filter(p => p.status === 'pending').length === 0 ? (
            <div className="text-center py-12 bg-white/5 rounded-2xl">
              <div className="text-6xl mb-4">✅</div>
              <p className="text-gray-400">暂无待审核内容</p>
              <p className="text-sm text-gray-500 mt-2">请先使用AI生成知识点</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pending.filter(p => p.status === 'pending').map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white/10 rounded-2xl p-6 border border-white/10"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-bold text-white">{item.knowledgePoint.name}</h3>
                        <span className="px-2 py-1 bg-blue-500/20 text-blue-300 text-xs rounded-full">
                          {item.knowledgePoint.grade}
                        </span>
                        <span className="px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-full">
                          {item.knowledgePoint.subject}
                        </span>
                      </div>
                      <p className="text-gray-400 text-sm mb-2">
                        提示词: {item.prompt}
                      </p>
                      <div className="text-xs text-gray-500">
                        生成时间: {formatDate(item.generatedAt)}
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => setPreviewItem(item)}
                        className="px-4 py-2 bg-blue-500/20 text-blue-300 rounded-lg hover:bg-blue-500/30"
                      >
                        👁️ 预览
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 审核预览弹窗 */}
      <AnimatePresence>
        {previewItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-slate-800 rounded-2xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto my-8"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-white">审核预览</h3>
                <button
                  onClick={() => setPreviewItem(null)}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
              
              {/* 知识点信息 */}
              <div className="space-y-6">
                <div className="bg-white/5 rounded-xl p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl font-bold text-white">{previewItem.knowledgePoint.name}</span>
                    <span className="px-2 py-1 bg-blue-500/20 text-blue-300 text-xs rounded-full">
                      {previewItem.knowledgePoint.grade}
                    </span>
                    <span className="px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-full">
                      {previewItem.knowledgePoint.subject}
                    </span>
                  </div>
                  <p className="text-gray-400 text-sm">提示词: {previewItem.prompt}</p>
                </div>
                
                {/* 骨架 */}
                <div className="bg-white/5 rounded-xl p-4">
                  <h4 className="font-bold text-white mb-3">🦴 骨架定义</h4>
                  <div className="space-y-2 text-gray-300">
                    <p><span className="text-gray-500">定义：</span>{previewItem.knowledgePoint.skeleton?.definition}</p>
                    <p><span className="text-gray-500">意义：</span>{previewItem.knowledgePoint.skeleton?.purpose}</p>
                    <p><span className="text-gray-500">相关：</span>{previewItem.knowledgePoint.skeleton?.relatedTopics?.join('、')}</p>
                  </div>
                </div>
                
                {/* 讲解 */}
                <div className="bg-white/5 rounded-xl p-4">
                  <h4 className="font-bold text-white mb-3">🎤 复述讲解</h4>
                  <div className="space-y-2 text-gray-300">
                    <p><span className="text-gray-500">讲解：</span>{previewItem.knowledgePoint.explanation?.content}</p>
                    <p><span className="text-gray-500">类比：</span>{previewItem.knowledgePoint.explanation?.analogy}</p>
                  </div>
                </div>
                
                {/* 例子 */}
                <div className="bg-white/5 rounded-xl p-4">
                  <h4 className="font-bold text-white mb-3">📝 典型例子</h4>
                  <p className="text-gray-300 whitespace-pre-line">{previewItem.knowledgePoint.example?.content}</p>
                </div>
                
                {/* 测试题 */}
                <div className="bg-white/5 rounded-xl p-4">
                  <h4 className="font-bold text-white mb-3">✏️ 测试题</h4>
                  <div className="space-y-4">
                    {previewItem.knowledgePoint.quiz?.questions?.map((q, i) => (
                      <div key={i} className="border-l-2 border-purple-500 pl-4">
                        <p className="text-white mb-2">{i + 1}. {q.question}</p>
                        <div className="space-y-1 text-sm text-gray-400">
                          {q.options.map(opt => (
                            <p key={opt.id} className={opt.isCorrect ? 'text-green-400' : ''}>
                              {opt.id}. {opt.text} {opt.isCorrect && '✓'}
                            </p>
                          ))}
                          <p className="text-gray-500 mt-1">解析: {q.explanation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* 操作按钮 */}
              <div className="flex gap-4 mt-8">
                <button
                  onClick={() => handleReject(previewItem.id)}
                  className="flex-1 py-3 bg-red-500/20 text-red-300 rounded-xl hover:bg-red-500/30"
                >
                  ✕ 拒绝
                </button>
                <button
                  onClick={() => handleApprove(previewItem.id)}
                  className="flex-1 py-3 bg-green-500/20 text-green-300 rounded-xl hover:bg-green-500/30"
                >
                  ✓ 审核通过
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
