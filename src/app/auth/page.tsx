'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import soundManager from '@/lib/sounds'
import { useUserStore } from '@/stores/userStore'

type AuthMode = 'login' | 'register'

export default function AuthPage() {
  const router = useRouter()
  const { login, register, isLoading } = useUserStore()
  
  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [grade, setGrade] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (mode === 'register') {
      // 注册验证
      if (!email || !username || !password) {
        setError('请填写所有必填字段')
        return
      }
      if (password !== confirmPassword) {
        setError('两次输入的密码不一致')
        return
      }
      if (password.length < 6) {
        setError('密码长度至少6位')
        return
      }

      const result = await register(email, username, password, grade)
      if (result.success) {
        soundManager.playSound('success')
        setSuccess('注册成功！正在跳转...')
        setTimeout(() => router.push('/'), 1500)
      } else {
        soundManager.playSound('wrong')
        setError(result.error || '注册失败')
      }
    } else {
      // 登录验证
      if (!email || !password) {
        setError('请输入邮箱和密码')
        return
      }

      const result = await login(email, password)
      if (result.success) {
        soundManager.playSound('success')
        setSuccess('登录成功！正在跳转...')
        setTimeout(() => router.push('/'), 1500)
      } else {
        soundManager.playSound('wrong')
        setError(result.error || '登录失败')
      }
    }
  }

  const switchMode = () => {
    setMode(mode === 'login' ? 'register' : 'login')
    setError('')
    setSuccess('')
    soundManager.playSound('click')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-yellow-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200 }}
            className="w-20 h-20 bg-gradient-to-br from-purple-600 to-pink-600 rounded-3xl flex items-center justify-center text-4xl mx-auto mb-4 shadow-xl"
          >
            📚
          </motion.div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            知识讲解AI
          </h1>
          <p className="text-gray-600 mt-2">
            {mode === 'login' ? '欢迎回来！' : '创建账号开始学习'}
          </p>
        </div>

        {/* 表单卡片 */}
        <div className="bg-white rounded-3xl shadow-2xl p-8">
          {/* 标签切换 */}
          <div className="flex mb-6 bg-gray-100 rounded-2xl p-1">
            <button
              onClick={() => {
                setMode('login')
                soundManager.playSound('click')
              }}
              className={`flex-1 py-3 rounded-xl font-medium transition-all ${
                mode === 'login'
                  ? 'bg-white text-purple-600 shadow-md'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              登录
            </button>
            <button
              onClick={() => {
                setMode('register')
                soundManager.playSound('click')
              }}
              className={`flex-1 py-3 rounded-xl font-medium transition-all ${
                mode === 'register'
                  ? 'bg-white text-purple-600 shadow-md'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              注册
            </button>
          </div>

          {/* 表单 */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 邮箱 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                邮箱 <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl text-gray-800 focus:border-purple-500 focus:outline-none transition-colors"
              />
            </div>

            {/* 用户名（仅注册） */}
            <AnimatePresence>
              {mode === 'register' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    用户名 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="你的昵称"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl text-gray-800 focus:border-purple-500 focus:outline-none transition-colors"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* 密码 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                密码 <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少6位密码"
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl text-gray-800 focus:border-purple-500 focus:outline-none transition-colors"
              />
            </div>

            {/* 确认密码（仅注册） */}
            <AnimatePresence>
              {mode === 'register' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    确认密码 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="再次输入密码"
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl text-gray-800 focus:border-purple-500 focus:outline-none transition-colors"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* 年级（仅注册） */}
            <AnimatePresence>
              {mode === 'register' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    年级（可选）
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl text-gray-800 focus:border-purple-500 focus:outline-none transition-colors"
                  >
                    <option value="" className="bg-white text-gray-800">选择你的年级</option>
                    <option value="小学3年级" className="bg-white text-gray-800">小学3年级</option>
                    <option value="小学4年级" className="bg-white text-gray-800">小学4年级</option>
                    <option value="小学5年级" className="bg-white text-gray-800">小学5年级</option>
                    <option value="小学6年级" className="bg-white text-gray-800">小学6年级</option>
                    <option value="初中1年级" className="bg-white text-gray-800">初中1年级</option>
                    <option value="初中2年级" className="bg-white text-gray-800">初中2年级</option>
                    <option value="初中3年级" className="bg-white text-gray-800">初中3年级</option>
                    <option value="高中1年级" className="bg-white text-gray-800">高中1年级</option>
                    <option value="高中2年级" className="bg-white text-gray-800">高中2年级</option>
                    <option value="高中3年级" className="bg-white text-gray-800">高中3年级</option>
                  </select>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 错误提示 */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-4 bg-red-50 border-2 border-red-200 rounded-xl text-red-600 text-center"
                >
                  <span className="mr-2">⚠️</span>
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* 成功提示 */}
            <AnimatePresence>
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-4 bg-green-50 border-2 border-green-200 rounded-xl text-green-600 text-center"
                >
                  <span className="mr-2">✅</span>
                  {success}
                </motion.div>
              )}
            </AnimatePresence>

            {/* 提交按钮 */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin">⚙️</span>
                  处理中...
                </span>
              ) : mode === 'login' ? (
                '登录'
              ) : (
                '注册'
              )}
            </button>
          </form>

          {/* 切换模式 */}
          <div className="mt-6 text-center">
            <button
              onClick={switchMode}
              className="text-purple-600 hover:text-purple-800 transition-colors"
            >
              {mode === 'login' ? '没有账号？立即注册' : '已有账号？立即登录'}
            </button>
          </div>

          {/* 游客模式 */}
          <div className="mt-4 text-center">
            <button
              onClick={() => {
                soundManager.playSound('click')
                router.push('/')
              }}
              className="text-gray-500 hover:text-gray-700 transition-colors text-sm"
            >
              以游客身份继续 →
            </button>
          </div>
        </div>

        {/* 底部信息 */}
        <div className="mt-6 text-center text-sm text-gray-500">
          <p>登录即表示同意我们的服务条款和隐私政策</p>
        </div>
      </motion.div>
    </div>
  )
}