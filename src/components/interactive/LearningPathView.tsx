'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import soundManager from '@/lib/sounds'
import ComponentLoader from './ComponentLoader'
import Quiz from './Quiz'
import type { LearningPath, LearningStep } from '@/types/learningPath'
import type { GenerateResponse } from '@/types'

interface LearningPathViewProps {
  path: LearningPath
  onComplete?: () => void
  onReset?: () => void
  userId?: string
}

export default function LearningPathView({
  path,
  onComplete,
  onReset,
  userId,
}: LearningPathViewProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [steps, setSteps] = useState<LearningStep[]>(path.steps)
  const [showSummary, setShowSummary] = useState(false)
  const [stepContent, setStepContent] = useState<GenerateResponse['data'] | null>(null)
  const [loading, setLoading] = useState(false)
  const [totalScore, setTotalScore] = useState(0)

  const currentStep = steps[currentStepIndex]
  const progress = Math.round((steps.filter(s => s.completed).length / steps.length) * 100)

  // 加载步骤内容
  useEffect(() => {
    if (currentStep && !currentStep.content) {
      loadStepContent(currentStep)
    } else if (currentStep?.content) {
      setStepContent(currentStep.content as any)
    }
  }, [currentStepIndex, currentStep])

  const loadStepContent = async (step: LearningStep) => {
    setLoading(true)
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          knowledgePoint: step.knowledgePoint,
        }),
      })
      
      const result = await response.json()
      
      if (result.success && result.data) {
        setStepContent(result.data)
        
        // 更新步骤内容
        const newSteps = [...steps]
        newSteps[currentStepIndex].content = result.data
        setSteps(newSteps)
      }
    } catch (error) {
      console.error('加载步骤内容失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStepComplete = async (score?: number) => {
    // 更新步骤状态
    const newSteps = [...steps]
    newSteps[currentStepIndex].completed = true
    if (score !== undefined) {
      newSteps[currentStepIndex].score = score
      setTotalScore(prev => prev + score)
    }
    setSteps(newSteps)

    // 更新服务器进度
    if (userId) {
      try {
        await fetch('/api/learning-path', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pathId: path.id,
            stepId: currentStep.id,
            completed: true,
            score,
            userId,
          }),
        })
      } catch (error) {
        console.error('更新进度失败:', error)
      }
    }

    soundManager.playSound('success')
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 },
    })

    // 检查是否完成所有步骤
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1)
      setStepContent(null)
    } else {
      setShowSummary(true)
      onComplete?.()
    }
  }

  const handleQuizAnswer = (isCorrect: boolean) => {
    if (isCorrect) {
      handleStepComplete(100)
    }
  }

  const handleRetry = () => {
    setCurrentStepIndex(0)
    setShowSummary(false)
    setTotalScore(0)
    const resetSteps = steps.map(s => ({ ...s, completed: false, score: undefined }))
    setSteps(resetSteps)
    setStepContent(null)
    soundManager.playSound('click')
  }

  const getStepIcon = (type: string) => {
    switch (type) {
      case 'prerequisite':
        return '📚'
      case 'core':
        return '🎯'
      case 'extension':
        return '🚀'
      case 'practice':
        return '✏️'
      default:
        return '📖'
    }
  }

  const getStepColor = (type: string) => {
    switch (type) {
      case 'prerequisite':
        return 'from-blue-500 to-cyan-500'
      case 'core':
        return 'from-purple-500 to-pink-500'
      case 'extension':
        return 'from-orange-500 to-yellow-500'
      case 'practice':
        return 'from-green-500 to-emerald-500'
      default:
        return 'from-gray-500 to-gray-600'
    }
  }

  const getStepTypeLabel = (type: string) => {
    switch (type) {
      case 'prerequisite':
        return '前置知识'
      case 'core':
        return '核心知识'
      case 'extension':
        return '拓展知识'
      case 'practice':
        return '练习巩固'
      default:
        return '学习'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-yellow-50">
      {/* 顶部进度条 */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-sm shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="flex-1">
              <h1 className="text-lg sm:text-xl font-bold text-gray-800 truncate">{path.title}</h1>
              <p className="text-xs sm:text-sm text-gray-500 truncate">{path.description}</p>
            </div>
            <button
              onClick={() => {
                soundManager.playSound('click')
                onReset?.()
              }}
              className="px-3 sm:px-4 py-1.5 sm:py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              ← 返回
            </button>
          </div>

          {/* 总进度条 */}
          <div className="mb-2 sm:mb-3">
            <div className="flex justify-between text-xs sm:text-sm text-gray-600 mb-1">
              <span>学习进度</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 sm:h-3 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          {/* 步骤导航 */}
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-1 sm:pb-2">
            {steps.map((step, index) => (
              <button
                key={step.id}
                onClick={() => {
                  if (step.completed || index <= currentStepIndex) {
                    setCurrentStepIndex(index)
                    setStepContent(step.content as any || null)
                    soundManager.playSound('click')
                  }
                }}
                disabled={!step.completed && index > currentStepIndex}
                className={`flex-shrink-0 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                  index === currentStepIndex
                    ? 'bg-purple-600 text-white shadow-md'
                    : step.completed
                    ? 'bg-green-100 text-green-700 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                <span className="mr-1">{step.completed ? '✓' : index + 1}</span>
                <span className="hidden sm:inline">{step.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        <AnimatePresence mode="wait">
          {!showSummary ? (
            <motion.div
              key={currentStepIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {/* 步骤信息卡片 */}
              <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl p-6 sm:p-8 mb-6 sm:mb-8">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className={`w-12 sm:w-16 h-12 sm:h-16 rounded-xl sm:rounded-2xl bg-gradient-to-br ${getStepColor(currentStep.type)} flex items-center justify-center text-2xl sm:text-3xl shadow-lg`}>
                    {getStepIcon(currentStep.type)}
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-1 sm:gap-2 mb-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        currentStep.type === 'prerequisite' ? 'bg-blue-100 text-blue-700' :
                        currentStep.type === 'core' ? 'bg-purple-100 text-purple-700' :
                        currentStep.type === 'extension' ? 'bg-orange-100 text-orange-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {getStepTypeLabel(currentStep.type)}
                      </span>
                      <span className="text-xs sm:text-sm text-gray-500">
                        步骤 {currentStepIndex + 1}/{steps.length}
                      </span>
                      <span className="text-xs sm:text-sm text-gray-500">
                        ⏱️ {currentStep.estimatedTime}分钟
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">
                      {currentStep.title}
                    </h2>
                    <p className="text-gray-600 text-sm sm:text-base">{currentStep.description}</p>
                  </div>
                </div>
              </div>

              {/* 步骤内容 */}
              <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl p-6 sm:p-8">
                {loading ? (
                  <div className="text-center py-12">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                      className="text-6xl mb-4 inline-block"
                    >
                      ⚙️
                    </motion.div>
                    <p className="text-gray-600">加载学习内容中...</p>
                  </div>
                ) : stepContent ? (
                  <div className="space-y-6">
                    {/* 知识讲解 */}
                    <div className="bg-purple-50 rounded-2xl p-6">
                      <h3 className="text-lg font-bold text-purple-700 mb-3 flex items-center gap-2">
                        <span>📖</span>
                        <span>知识讲解</span>
                      </h3>
                      <p className="text-gray-700 leading-relaxed">{stepContent.explanation}</p>
                    </div>

                    {/* 交互组件 */}
                    <div className="bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl p-6">
                      <h3 className="text-lg font-bold text-purple-700 mb-4 flex items-center gap-2">
                        <span>🎮</span>
                        <span>互动体验</span>
                      </h3>
                      <ComponentLoader
                        componentType={stepContent.component}
                        props={stepContent.props}
                        onAnswer={handleQuizAnswer}
                        onMatch={() => soundManager.playSound('correct')}
                        onComplete={() => handleStepComplete(100)}
                        onValueChange={() => {}}
                      />
                    </div>

                    {/* 练习题 */}
                    {stepContent.questions && stepContent.questions.length > 0 && (
                      <div className="bg-white border-2 border-purple-100 rounded-2xl p-6">
                        <h3 className="text-lg font-bold text-purple-700 mb-4 flex items-center gap-2">
                          <span>✏️</span>
                          <span>练习题</span>
                        </h3>
                        {stepContent.questions.map((q, index) => (
                          <div key={q.id} className={index > 0 ? 'mt-6 pt-6 border-t border-purple-100' : ''}>
                            <Quiz
                              question={q.question}
                              options={q.options}
                              onAnswer={(isCorrect) => {
                                if (isCorrect && index === stepContent.questions!.length - 1) {
                                  handleStepComplete(100)
                                }
                              }}
                              explanation={q.explanation}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">📚</div>
                    <p className="text-gray-600">暂无内容</p>
                  </div>
                )}
              </div>

              {/* 底部操作 */}
              <div className="flex flex-col sm:flex-row justify-center mt-6 sm:mt-8 gap-3 sm:gap-4">
                {currentStepIndex > 0 && (
                  <button
                    onClick={() => {
                      setCurrentStepIndex(currentStepIndex - 1)
                      setStepContent(steps[currentStepIndex - 1].content as any || null)
                      soundManager.playSound('click')
                    }}
                    className="w-full sm:w-auto px-5 sm:px-6 py-2.5 sm:py-3 bg-white text-gray-700 font-semibold rounded-full hover:bg-gray-50 transition-all shadow-md"
                  >
                    ← 上一步
                  </button>
                )}
                <button
                  onClick={() => handleStepComplete()}
                  className="w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:opacity-90 transition-all shadow-lg"
                >
                  {currentStepIndex < steps.length - 1 ? '下一步 →' : '完成学习 🎉'}
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="summary"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              {/* 学习总结 */}
              <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl p-6 sm:p-8 max-w-2xl mx-auto">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200 }}
                  className="text-6xl sm:text-8xl mb-4 sm:mb-6"
                >
                  🎉
                </motion.div>

                <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-3 sm:mb-4">
                  恭喜完成学习路径！
                </h2>

                <p className="text-gray-600 mb-6 sm:mb-8 text-sm sm:text-base">
                  你已经完成了「{path.title}」的所有学习步骤
                </p>

                {/* 成绩统计 */}
                <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-8">
                  <div className="bg-purple-50 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                    <div className="text-2xl sm:text-3xl font-bold text-purple-600">
                      {steps.length}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-600">完成步骤</div>
                  </div>
                  <div className="bg-green-50 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                    <div className="text-2xl sm:text-3xl font-bold text-green-600">
                      {path.estimatedTotalTime}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-600">预计时间(分)</div>
                  </div>
                  <div className="bg-blue-50 rounded-xl sm:rounded-2xl p-3 sm:p-4">
                    <div className="text-2xl sm:text-3xl font-bold text-blue-600">
                      {totalScore}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-600">总得分</div>
                  </div>
                </div>

                {/* 步骤完成情况 */}
                <div className="text-left mb-6 sm:mb-8">
                  <h3 className="text-base sm:text-lg font-bold text-gray-800 mb-3 sm:mb-4">学习步骤完成情况</h3>
                  <div className="space-y-1 sm:space-y-2">
                    {steps.map((step, index) => (
                      <div
                        key={step.id}
                        className={`flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg sm:rounded-xl ${
                          step.completed ? 'bg-green-50' : 'bg-gray-50'
                        }`}
                      >
                        <span className={`w-6 sm:w-8 h-6 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm ${
                          step.completed ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
                        }`}>
                          {step.completed ? '✓' : index + 1}
                        </span>
                        <span className={`text-sm sm:text-base ${step.completed ? 'text-green-700' : 'text-gray-500'}`}>
                          {step.title}
                        </span>
                        {step.score !== undefined && (
                          <span className="ml-auto text-xs sm:text-sm text-gray-500">
                            {step.score}分
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
                  <button
                    onClick={handleRetry}
                    className="w-full sm:w-auto px-5 sm:px-6 py-2.5 sm:py-3 bg-gray-100 text-gray-700 font-semibold rounded-full hover:bg-gray-200 transition-all"
                  >
                    🔄 重新学习
                  </button>
                  <button
                    onClick={() => {
                      soundManager.playSound('click')
                      onReset?.()
                    }}
                    className="w-full sm:w-auto px-5 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:opacity-90 transition-all"
                  >
                    📚 学习新知识
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 学习提示 */}
      <div className="fixed bottom-3 sm:bottom-4 right-3 sm:right-4 z-50">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl sm:rounded-2xl shadow-xl p-3 sm:p-4 max-w-xs sm:max-w-sm"
        >
          <div className="flex items-start gap-2 sm:gap-3">
            <div className="text-xl sm:text-2xl">💡</div>
            <div>
              <div className="font-bold text-gray-800 mb-1 text-sm sm:text-base">学习小贴士</div>
              <p className="text-xs sm:text-sm text-gray-600">
                {currentStep?.type === 'prerequisite' && '打好基础很重要，认真理解前置知识'}
                {currentStep?.type === 'core' && '这是核心内容，仔细学习每个细节'}
                {currentStep?.type === 'extension' && '拓展知识能帮助你更深入理解'}
                {currentStep?.type === 'practice' && '多练习才能真正掌握知识'}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}