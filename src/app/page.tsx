'use client'

import { useState, useEffect, useRef } from 'react'

// 声明 SpeechRecognition 类型
declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition
    webkitSpeechRecognition: typeof SpeechRecognition
  }

  class SpeechRecognition {
    lang: string
    continuous: boolean
    interimResults: boolean
    onstart: (() => void) | null
    onresult: ((event: any) => void) | null
    onend: (() => void) | null
    onerror: ((event: any) => void) | null
    start: () => void
    stop: () => void
  }
}
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import confetti from 'canvas-confetti'
import soundManager from '@/lib/sounds'
import { getPopularTopics } from '@/lib/analyzer'
import FiveStepLearning from '@/components/interactive/FiveStepLearning'
import ReviewNotification from '@/components/interactive/ReviewNotification'
import { useUserStore } from '@/stores/userStore'
import { usePointsStore } from '@/stores/pointsStore'
import LearningPathView from '@/components/interactive/LearningPathView'
import type { GenerateResponse } from '@/types'

interface HistoryItem {
  id: string
  topic: string
  timestamp: number
}

const HISTORY_KEY = 'knowledge_history'
const MAX_HISTORY = 10

export default function HomePage() {
  const router = useRouter()
  const { user, isLoggedIn, isHydrated, hydrate } = useUserStore()
  const { userPoints, initializeAchievements } = usePointsStore()
  const [selectedTopic, setSelectedTopic] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedContent, setGeneratedContent] = useState<GenerateResponse | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [searchResults, setSearchResults] = useState<string[]>([])
  const [showSearchResults, setShowSearchResults] = useState(false)

  const popularTopics = getPopularTopics()
  
  // 按年级分组热门知识点
  const groupedTopics = popularTopics.reduce((groups, topic) => {
    const grade = topic.grade || '其他'
    if (!groups[grade]) {
      groups[grade] = []
    }
    groups[grade].push(topic)
    return groups
  }, {} as Record<string, typeof popularTopics>)

  // 初始化积分系统
  useEffect(() => {
    initializeAchievements()
  }, [initializeAchievements])
  
  // 水合用户状态
  useEffect(() => {
    hydrate()
  }, [hydrate])

  // 加载历史记录
  useEffect(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY)
      if (saved) {
        setHistory(JSON.parse(saved))
      }
    } catch (e) {
      console.error('加载历史记录失败:', e)
    }
  }, [])

  // 保存历史记录
  const saveToHistory = (topic: string) => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      topic,
      timestamp: Date.now(),
    }
    
    const newHistory = [newItem, ...history.filter(h => h.topic !== topic)].slice(0, MAX_HISTORY)
    setHistory(newHistory)
    
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory))
    } catch (e) {
      console.error('保存历史记录失败:', e)
    }
  }

  // 清除历史记录
  const clearHistory = () => {
    setHistory([])
    try {
      localStorage.removeItem(HISTORY_KEY)
    } catch (e) {
      console.error('清除历史记录失败:', e)
    }
  }

  // 获取所有可用的知识点（从热门话题和历史记录中合并）
  const getAllTopics = () => {
    const topics = new Set<string>()
    popularTopics.forEach(topic => topics.add(topic.text))
    history.forEach(item => topics.add(item.topic))
    return Array.from(topics)
  }
  
  // 搜索知识点
  const handleSearch = (query: string) => {
    setSearchQuery(query)
    if (query.trim()) {
      const allTopics = getAllTopics()
      const results = allTopics.filter(topic => 
        topic.toLowerCase().includes(query.toLowerCase())
      )
      setSearchResults(results)
      setShowSearchResults(true)
    } else {
      setSearchResults([])
      setShowSearchResults(false)
    }
  }

  // 选择知识点
  const selectTopic = (topic: string) => {
    setSelectedTopic(topic)
    setSearchQuery('')
    setShowSearchResults(false)
    handleGenerate(topic)
  }

  const [learningPath, setLearningPath] = useState<any>(null)
  const [showLearningPath, setShowLearningPath] = useState(false)
  const [selectedGrade, setSelectedGrade] = useState<string>('自动判断')

  const grades = [
    '自动判断',
    '小学1年级',
    '小学2年级',
    '小学3年级',
    '小学4年级',
    '小学5年级',
    '小学6年级',
    '初中1年级',
    '初中2年级',
    '初中3年级',
    '高中1年级',
    '高中2年级',
    '高中3年级'
  ]

  const handleGenerate = async (topic: string) => {
    if (!topic.trim()) {
      setError('请选择知识点')
      soundManager.playSound('wrong')
      return
    }

    setIsGenerating(true)
    setError(null)
    soundManager.playSound('click')

    try {
      // 调用 API 生成内容
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          knowledgePoint: topic,
          userContext: {
            grade: selectedGrade !== '自动判断' ? selectedGrade : undefined
          }
        }),
      })

      const result: GenerateResponse = await response.json()
      
      if (!result.success || !result.data) {
        throw new Error(result.error || '生成内容失败')
      }

      setGeneratedContent(result)

      // 保存到历史记录
      saveToHistory(topic)

      // 如果来自缓存，显示提示
      if (result.fromCache) {
        soundManager.playSound('click')
      } else {
        soundManager.playSound('success')
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        })
      }

      setShowResult(true)
    } catch (err) {
      console.error('生成失败:', err)
      setError('生成失败，请重试')
      soundManager.playSound('wrong')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleGenerateLearningPath = async (topic: string) => {
    if (!topic.trim()) {
      setError('请选择知识点')
      soundManager.playSound('wrong')
      return
    }

    setIsGenerating(true)
    setError(null)
    soundManager.playSound('click')

    try {
      // 调用 API 生成学习路径
      const response = await fetch('/api/learning-path', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          knowledgePoint: topic,
          grade: selectedGrade !== '自动判断' ? selectedGrade : undefined
        }),
      })

      const result = await response.json()
      
      if (!result.success || !result.data) {
        throw new Error(result.error || '生成学习路径失败')
      }

      setLearningPath(result.data)

      // 保存到历史记录
      saveToHistory(topic)

      soundManager.playSound('success')
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      })

      setShowLearningPath(true)
    } catch (err) {
      console.error('生成学习路径失败:', err)
      setError('生成学习路径失败，请重试')
      soundManager.playSound('wrong')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleReset = () => {
    setShowResult(false)
    setShowLearningPath(false)
    setSelectedTopic('')
    setSearchQuery('')
    setShowSearchResults(false)
    setGeneratedContent(null)
    setLearningPath(null)
    setError(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-yellow-50">
      {!showResult && !showLearningPath ? (
        <div className="flex flex-col items-center justify-center min-h-screen px-4">
          {/* Logo 和标题 */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
              知识讲解AI
            </h1>
            <p className="text-gray-600 text-lg">选择知识点，马上开始学习</p>
          </motion.div>

          {/* 搜索和选择区域 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl"
          >
            <div className="bg-white rounded-3xl shadow-2xl p-6">
              {/* 搜索区域 */}
              <div className="relative mb-6">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="搜索知识点..."
                  className="w-full p-5 text-xl text-gray-800 rounded-2xl border-2 border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-purple-400 transition-all"
                />
                {/* 搜索图标 */}
                <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                  🔍
                </div>
              </div>
              
              {/* 搜索结果 */}
              <AnimatePresence>
                {showSearchResults && searchResults.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, maxHeight: 0 }}
                    animate={{ opacity: 1, maxHeight: 300 }}
                    exit={{ opacity: 0, maxHeight: 0 }}
                    className="mb-6 bg-gray-50 rounded-xl border border-gray-200 overflow-y-auto max-h-60"
                  >
                    {searchResults.map((result, index) => (
                      <button
                        key={result}
                        onClick={() => selectTopic(result)}
                        className="w-full px-4 py-3 text-left hover:bg-purple-50 transition-colors border-b border-gray-100 last:border-b-0"
                      >
                        {result}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
              
              {/* 年级选择 */}
              <div className="mb-6">
                <label className="block text-gray-700 font-semibold mb-3">选择年级</label>
                <select
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(e.target.value)}
                  className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-purple-400 transition-all text-gray-800"
                >
                  {grades.map((grade) => (
                    <option key={grade} value={grade} className="bg-white text-gray-800">
                      {grade}
                    </option>
                  ))}
                </select>
              </div>
              
              {/* 当前选择的知识点 */}
              {selectedTopic && (
                <div className="mb-6 p-4 bg-purple-50 rounded-xl border border-purple-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-purple-600">📚</span>
                      <span className="font-medium text-gray-800">{selectedTopic}</span>
                    </div>
                    <button
                      onClick={() => setSelectedTopic('')}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
              
              {/* 学习模式选择 */}
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => handleGenerate(selectedTopic)}
                  disabled={isGenerating || !selectedTopic.trim()}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white text-lg font-semibold py-4 rounded-2xl hover:opacity-90 active:scale-98 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
                >
                  {isGenerating ? '生成中...' : '开始学习 🚀'}
                </button>
                <button
                  onClick={() => handleGenerateLearningPath(selectedTopic)}
                  disabled={isGenerating || !selectedTopic.trim()}
                  className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-lg font-semibold py-4 rounded-2xl hover:opacity-90 active:scale-98 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
                >
                  {isGenerating ? '生成中...' : '完整学习路径 📚'}
                </button>
              </div>
            </div>
            
            {/* 错误提示 */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mt-4 p-4 bg-red-50 border-2 border-red-200 rounded-2xl text-red-600 text-center"
                >
                  <span className="mr-2">⚠️</span>
                  {error}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* 热门知识点 - 按年级分组 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-8 w-full max-w-2xl"
          >
            <p className="text-gray-500 text-center mb-6">热门知识点：</p>
            <div className="space-y-8">
              {Object.entries(groupedTopics).map(([grade, topics], index) => (
                <motion.div
                  key={grade}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + index * 0.1 }}
                >
                  <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
                    {grade === '小学1-3年级' && '🏫'}
                    {grade === '小学4-6年级' && '🎒'}
                    {grade === '初中' && '📚'}
                    {grade === '高中' && '🎓'}
                    {grade === '其他' && '🔍'}
                    {grade}
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {topics.map((topic, topicIndex) => (
                      <motion.button
                        key={topic.text}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 + index * 0.1 + topicIndex * 0.05 }}
                        onClick={() => selectTopic(topic.text)}
                        onMouseEnter={() => soundManager.playSound('hover')}
                        className="px-5 py-2 bg-white rounded-full text-purple-600 font-medium shadow-md hover:shadow-lg hover:scale-105 transition-all border-2 border-purple-200"
                      >
                        {topic.text}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* 历史记录 */}
          {history.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-8 w-full max-w-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <p className="text-gray-500">最近学习：</p>
                <button
                  onClick={clearHistory}
                  className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
                >
                  清除记录
                </button>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                {history.map((item, index) => (
                  <motion.button
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 + index * 0.05 }}
                    onClick={() => selectTopic(item.topic)}
                    onMouseEnter={() => soundManager.playSound('hover')}
                    className="px-4 py-2 bg-gray-100 rounded-full text-gray-600 font-medium hover:bg-gray-200 hover:scale-105 transition-all"
                  >
                    <span className="mr-1">🕐</span>
                    {item.topic}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      ) : showLearningPath && learningPath ? (
        <LearningPathView
          path={learningPath}
          onComplete={() => {
            soundManager.playSound('success')
            confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } })
          }}
          onReset={handleReset}
          userId={user?.id}
        />
      ) : (
        <FiveStepLearning
          knowledgePoint={selectedTopic}
          onComplete={() => {
            soundManager.playSound('success')
            confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } })
          }}
          onRestart={handleReset}
        />
      )}

      {/* 加载动画覆盖层 */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
          >
            <LoadingAnimation />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 底部链接 */}
      <div className="fixed bottom-4 left-4 z-40 flex gap-2">
        <a
          href="/admin"
          className="px-3 py-2 bg-white/80 backdrop-blur-sm text-gray-500 text-sm rounded-lg hover:bg-white hover:text-gray-700 transition-all shadow-md"
        >
          ⚙️ 管理后台
        </a>
      </div>

      {/* 用户状态和积分显示 */}
      <div className="fixed top-4 right-4 z-40 flex items-center gap-3">
        {/* 复习提醒 */}
        <ReviewNotification />
        
        {/* 积分显示 */}
        <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full shadow-md">
          <span className="text-lg">🪙</span>
          <span className="text-white font-bold">{userPoints.totalPoints}</span>
          <span className="text-white/80 text-sm">积分</span>
        </div>
        
        {/* 连续学习天数 */}
        {userPoints.currentStreak > 0 && (
          <div className="flex items-center gap-1 px-3 py-2 bg-gradient-to-r from-red-500 to-pink-500 rounded-full shadow-md">
            <span>🔥</span>
            <span className="text-white font-bold">{userPoints.currentStreak}</span>
            <span className="text-white/80 text-sm">天</span>
          </div>
        )}
        
        {/* 用户登录状态 */}
        {isLoggedIn && user ? (
          <button
            onClick={() => {
              soundManager.playSound('click')
              router.push('/profile')
            }}
            className="flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full shadow-md hover:shadow-lg transition-all"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-sm">
              {user.avatar || '👤'}
            </div>
            <span className="text-gray-700 font-medium">{user.username}</span>
          </button>
        ) : (
          <button
            onClick={() => {
              soundManager.playSound('click')
              router.push('/auth')
            }}
            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full shadow-md hover:shadow-lg transition-all"
          >
            登录 / 注册
          </button>
        )}
      </div>
    </div>
  )
}

function LoadingAnimation() {
  return (
    <div className="bg-white rounded-3xl p-8 shadow-2xl max-w-md mx-4">
      <div className="text-center space-y-6">
        {/* 动画图标 */}
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 360],
          }}
          transition={{
            scale: { duration: 1.5, repeat: Infinity },
            rotate: { duration: 3, repeat: Infinity, ease: 'linear' },
          }}
          className="text-8xl"
        >
          🧠
        </motion.div>

        {/* 文字说明 */}
        <div className="space-y-2">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-xl font-semibold text-gray-800"
          >
            AI 正在思考...
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="space-y-2"
          >
            <p className="text-gray-600">分析知识点</p>
            <p className="text-gray-600">选择最佳交互方式</p>
            <p className="text-gray-600">生成学习内容</p>
          </motion.div>
        </div>

        {/* 进度条 */}
        <motion.div
          initial={{ width: '0%' }}
          animate={{ width: ['0%', '33%', '66%', '90%'] }}
          transition={{ duration: 2 }}
          className="h-2 bg-purple-100 rounded-full overflow-hidden"
        >
          <motion.div
            className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
            animate={{ width: ['0%', '33%', '66%', '90%'] }}
            transition={{ duration: 2 }}
          />
        </motion.div>
      </div>
    </div>
  )
}
