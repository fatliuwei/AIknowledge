'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import soundManager from '@/lib/sounds'
import { useUserStore } from '@/stores/userStore'

export default function ProfilePage() {
  const router = useRouter()
  const { user, isLoggedIn, logout, updateProfile, refreshProfile } = useUserStore()
  
  const [isEditing, setIsEditing] = useState(false)
  const [username, setUsername] = useState('')
  const [grade, setGrade] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    if (!isLoggedIn) {
      router.push('/auth')
      return
    }
    
    if (user) {
      setUsername(user.username)
      setGrade(user.grade || '')
    }
    
    // 刷新用户信息
    refreshProfile()
  }, [isLoggedIn, user, router, refreshProfile])

  const handleSave = async () => {
    setIsSaving(true)
    setMessage({ type: '', text: '' })
    
    const result = await updateProfile({ username, grade })
    
    if (result.success) {
      soundManager.playSound('success')
      setMessage({ type: 'success', text: '保存成功！' })
      setIsEditing(false)
    } else {
      soundManager.playSound('wrong')
      setMessage({ type: 'error', text: result.error || '保存失败' })
    }
    
    setIsSaving(false)
  }

  const handleLogout = () => {
    logout()
    soundManager.playSound('click')
    router.push('/')
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-spin">⚙️</div>
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  // 计算正确率
  const accuracy = user.learningStats.totalAnswers > 0
    ? Math.round((user.learningStats.correctAnswers / user.learningStats.totalAnswers) * 100)
    : 0

  // 格式化学习时长
  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) {
      return `${hours}小时${minutes}分钟`
    }
    return `${minutes}分钟`
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-yellow-50">
      {/* 顶部导航 */}
      <header className="bg-white/80 backdrop-blur-sm shadow-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => {
              soundManager.playSound('click')
              router.push('/')
            }}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <span>←</span>
            <span>返回首页</span>
          </button>
          <h1 className="text-xl font-bold text-gray-800">个人中心</h1>
          <button
            onClick={handleLogout}
            className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            退出登录
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* 用户信息卡片 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl p-8 mb-8"
        >
          <div className="flex items-start gap-6">
            {/* 头像 */}
            <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center text-4xl text-white shadow-lg">
              {user.avatar || '👤'}
            </div>
            
            {/* 用户信息 */}
            <div className="flex-1">
              {isEditing ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      用户名
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      年级
                    </label>
                    <select
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
                    >
                      <option value="">未设置</option>
                      <option value="小学3年级">小学3年级</option>
                      <option value="小学4年级">小学4年级</option>
                      <option value="小学5年级">小学5年级</option>
                      <option value="小学6年级">小学6年级</option>
                      <option value="初中1年级">初中1年级</option>
                      <option value="初中2年级">初中2年级</option>
                      <option value="初中3年级">初中3年级</option>
                      <option value="高中1年级">高中1年级</option>
                      <option value="高中2年级">高中2年级</option>
                      <option value="高中3年级">高中3年级</option>
                    </select>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={handleSave}
                      disabled={isSaving}
                      className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:opacity-90 transition-all disabled:opacity-50"
                    >
                      {isSaving ? '保存中...' : '保存'}
                    </button>
                    <button
                      onClick={() => {
                        setIsEditing(false)
                        setUsername(user.username)
                        setGrade(user.grade || '')
                        soundManager.playSound('click')
                      }}
                      className="px-6 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all"
                    >
                      取消
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-2xl font-bold text-gray-800">{user.username}</h2>
                    <button
                      onClick={() => {
                        setIsEditing(true)
                        soundManager.playSound('click')
                      }}
                      className="text-purple-600 hover:text-purple-800 transition-colors"
                    >
                      ✏️ 编辑
                    </button>
                  </div>
                  <p className="text-gray-600 mb-1">📧 {user.email}</p>
                  {user.grade && (
                    <p className="text-gray-600 mb-1">🎓 {user.grade}</p>
                  )}
                  <p className="text-sm text-gray-400">
                    加入时间：{new Date(user.createdAt).toLocaleDateString('zh-CN')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 消息提示 */}
          {message.text && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-4 p-4 rounded-xl text-center ${
                message.type === 'success'
                  ? 'bg-green-50 text-green-600'
                  : 'bg-red-50 text-red-600'
              }`}
            >
              {message.text}
            </motion.div>
          )}
        </motion.div>

        {/* 学习统计 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-3xl shadow-xl p-8 mb-8"
        >
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <span>📊</span>
            <span>学习统计</span>
          </h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-purple-50 rounded-2xl p-4 text-center">
              <div className="text-3xl font-bold text-purple-600">
                {user.learningStats.totalTopics}
              </div>
              <div className="text-sm text-gray-600">学习知识点</div>
            </div>
            <div className="bg-blue-50 rounded-2xl p-4 text-center">
              <div className="text-3xl font-bold text-blue-600">
                {formatTime(user.learningStats.totalTime)}
              </div>
              <div className="text-sm text-gray-600">学习时长</div>
            </div>
            <div className="bg-green-50 rounded-2xl p-4 text-center">
              <div className="text-3xl font-bold text-green-600">
                {user.learningStats.completedSteps}
              </div>
              <div className="text-sm text-gray-600">完成步骤</div>
            </div>
            <div className="bg-orange-50 rounded-2xl p-4 text-center">
              <div className="text-3xl font-bold text-orange-600">
                {accuracy}%
              </div>
              <div className="text-sm text-gray-600">答题正确率</div>
            </div>
          </div>

          {/* 正确率进度条 */}
          <div className="mt-6">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>答题正确率</span>
              <span>{user.learningStats.correctAnswers} / {user.learningStats.totalAnswers}</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${accuracy}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"
              />
            </div>
          </div>
        </motion.div>

        {/* 成就徽章 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-3xl shadow-xl p-8 mb-8"
        >
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <span>🏆</span>
            <span>学习成就</span>
          </h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* 初学者 */}
            <div className={`rounded-2xl p-4 text-center ${
              user.learningStats.totalTopics >= 1
                ? 'bg-yellow-50 border-2 border-yellow-200'
                : 'bg-gray-50 border-2 border-gray-200 opacity-50'
            }`}>
              <div className="text-3xl mb-2">🌟</div>
              <div className="font-medium text-gray-800">初学者</div>
              <div className="text-xs text-gray-500">学习1个知识点</div>
            </div>

            {/* 勤奋学习 */}
            <div className={`rounded-2xl p-4 text-center ${
              user.learningStats.totalTopics >= 10
                ? 'bg-blue-50 border-2 border-blue-200'
                : 'bg-gray-50 border-2 border-gray-200 opacity-50'
            }`}>
              <div className="text-3xl mb-2">📚</div>
              <div className="font-medium text-gray-800">勤奋学习</div>
              <div className="text-xs text-gray-500">学习10个知识点</div>
            </div>

            {/* 答题高手 */}
            <div className={`rounded-2xl p-4 text-center ${
              accuracy >= 80 && user.learningStats.totalAnswers >= 10
                ? 'bg-green-50 border-2 border-green-200'
                : 'bg-gray-50 border-2 border-gray-200 opacity-50'
            }`}>
              <div className="text-3xl mb-2">🎯</div>
              <div className="font-medium text-gray-800">答题高手</div>
              <div className="text-xs text-gray-500">正确率80%+</div>
            </div>

            {/* 学习达人 */}
            <div className={`rounded-2xl p-4 text-center ${
              user.learningStats.totalTime >= 3600
                ? 'bg-purple-50 border-2 border-purple-200'
                : 'bg-gray-50 border-2 border-gray-200 opacity-50'
            }`}>
              <div className="text-3xl mb-2">⏰</div>
              <div className="font-medium text-gray-800">学习达人</div>
              <div className="text-xs text-gray-500">学习1小时+</div>
            </div>
          </div>
        </motion.div>

        {/* 快捷操作 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <button
            onClick={() => {
              soundManager.playSound('click')
              router.push('/')
            }}
            className="bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl p-6 text-left hover:opacity-90 transition-all shadow-lg"
          >
            <div className="text-3xl mb-2">🚀</div>
            <div className="text-xl font-bold">继续学习</div>
            <div className="text-purple-200">输入新知识点开始学习</div>
          </button>

          <button
            onClick={() => {
              soundManager.playSound('click')
              router.push('/admin')
            }}
            className="bg-white rounded-2xl p-6 text-left hover:shadow-lg transition-all border-2 border-gray-100"
          >
            <div className="text-3xl mb-2">⚙️</div>
            <div className="text-xl font-bold text-gray-800">管理后台</div>
            <div className="text-gray-500">查看缓存和系统设置</div>
          </button>
        </motion.div>
      </div>
    </div>
  )
}