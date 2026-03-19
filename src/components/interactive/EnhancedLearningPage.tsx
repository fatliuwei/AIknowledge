'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import soundManager from '@/lib/sounds'
import GeometryCanvas from './GeometryCanvas'
import VideoPlayer from './VideoPlayer'
import Quiz from './Quiz'
import { usePointsStore } from '@/stores/pointsStore'
import type { GenerateResponse, Question } from '@/types'

interface LearningStep {
  id: string
  type: 'video' | 'interactive' | 'quiz'
  title: string
  content: any
  completed: boolean
}

interface EnhancedLearningPageProps {
  content: GenerateResponse['data']
  onComplete?: () => void
  onReset?: () => void
}

export default function EnhancedLearningPage({
  content,
  onComplete,
  onReset,
}: EnhancedLearningPageProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [steps, setSteps] = useState<LearningStep[]>([])
  const [showSummary, setShowSummary] = useState(false)
  const [score, setScore] = useState(0)
  const [totalQuestions, setTotalQuestions] = useState(0)
  
  // 积分 Store
  const { addPoints, initializeAchievements, userPoints } = usePointsStore()

  // 初始化成就
  useEffect(() => {
    initializeAchievements()
  }, [initializeAchievements])

  // 初始化学习步骤
  useEffect(() => {
    if (!content) return

    const learningSteps: LearningStep[] = []

    // 1. 视频讲解步骤（如果有视频）
    if (content.props.videoUrl) {
      learningSteps.push({
        id: 'video-intro',
        type: 'video',
        title: '视频讲解',
        content: {
          url: content.props.videoUrl,
          title: content.explanation.substring(0, 50) + '...',
          markers: content.props.videoMarkers || [],
          interactiveQuestions: content.props.videoQuestions || [],
        },
        completed: false,
      })
    }

    // 2. 交互式学习步骤
    if (content.interactiveType === 'slider' && content.props.shapeType) {
      learningSteps.push({
        id: 'interactive-geometry',
        type: 'interactive',
        title: '互动探索',
        content: {
          shapeType: content.props.shapeType,
        },
        completed: false,
      })
    } else if (content.component) {
      learningSteps.push({
        id: 'interactive-component',
        type: 'interactive',
        title: '互动体验',
        content: {
          component: content.component,
          props: content.props,
        },
        completed: false,
      })
    }

    // 3. 练习题步骤
    if (content.questions && content.questions.length > 0) {
      learningSteps.push({
        id: 'quiz-practice',
        type: 'quiz',
        title: '知识测验',
        content: {
          questions: content.questions,
        },
        completed: false,
      })
      setTotalQuestions(content.questions.length)
    }

    setSteps(learningSteps)
    setCurrentStep(0)
  }, [content])

  const handleStepComplete = () => {
    const newSteps = [...steps]
    newSteps[currentStep].completed = true
    setSteps(newSteps)

    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
      soundManager.playSound('success')
    } else {
      // 所有步骤完成 - 添加积分
      addPoints('complete_learning', '完成学习')
      
      // 检查是否获得满分
      if (score === totalQuestions && totalQuestions > 0) {
        addPoints('perfect_score', '测验满分')
      }
      
      setShowSummary(true)
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 },
      })
      soundManager.playSound('success')
      onComplete?.()
    }
  }

  const handleQuizAnswer = (isCorrect: boolean) => {
    if (isCorrect) {
      setScore(prev => prev + 1)
    }
  }

  const handleRetry = () => {
    setCurrentStep(0)
    setShowSummary(false)
    setScore(0)
    const resetSteps = steps.map(step => ({ ...step, completed: false }))
    setSteps(resetSteps)
    soundManager.playSound('click')
  }

  const getStepIcon = (type: string) => {
    switch (type) {
      case 'video':
        return '🎬'
      case 'interactive':
        return '🎮'
      case 'quiz':
        return '✏️'
      default:
        return '📚'
    }
  }

  const getStepColor = (type: string) => {
    switch (type) {
      case 'video':
        return 'from-blue-500 to-cyan-500'
      case 'interactive':
        return 'from-purple-500 to-pink-500'
      case 'quiz':
        return 'from-green-500 to-emerald-500'
      default:
        return 'from-gray-500 to-gray-600'
    }
  }

  if (!content) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">📚</div>
          <p className="text-gray-600">加载学习内容中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-yellow-50">
      {/* 顶部进度条 */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-sm shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-xl font-bold text-gray-800 truncate">
              {content.explanation.substring(0, 30)}...
            </h1>
            <button
              onClick={onReset}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              ← 返回
            </button>
          </div>

          {/* 步骤进度 */}
          <div className="flex items-center gap-2">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{
                    scale: currentStep === index ? 1.1 : 1,
                    backgroundColor: step.completed ? '#10b981' : currentStep === index ? '#8b5cf6' : '#e5e7eb',
                  }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-md ${
                    currentStep === index ? 'ring-4 ring-purple-200' : ''
                  }`}
                >
                  {step.completed ? '✓' : index + 1}
                </motion.div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-8 h-1 mx-1 rounded-full ${
                      step.completed ? 'bg-green-500' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* 步骤标题 */}
          <div className="flex justify-between mt-2 text-sm text-gray-600">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`flex-1 text-center ${
                  currentStep === index ? 'font-bold text-purple-600' : ''
                }`}
              >
                {step.title}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {!showSummary ? (
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {/* 知识讲解卡片 */}
              <div className="bg-white rounded-3xl shadow-xl p-8 mb-8">
                <div className="flex items-start gap-4">
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${getStepColor(steps[currentStep]?.type)} flex items-center justify-center text-3xl shadow-lg`}>
                    {getStepIcon(steps[currentStep]?.type)}
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">
                      {steps[currentStep]?.title}
                    </h2>
                    <p className="text-gray-600 leading-relaxed">
                      {content.explanation}
                    </p>
                  </div>
                </div>
              </div>

              {/* 步骤内容 */}
              <div className="bg-white rounded-3xl shadow-xl p-8">
                {steps[currentStep]?.type === 'video' && (
                  <VideoPlayer
                    url={steps[currentStep].content.url}
                    title={steps[currentStep].content.title}
                    markers={steps[currentStep].content.markers}
                    interactiveQuestions={steps[currentStep].content.interactiveQuestions}
                    onComplete={handleStepComplete}
                    onQuestionAnswer={(index, isCorrect) => {
                      if (isCorrect) {
                        setScore(prev => prev + 1)
                      }
                    }}
                  />
                )}

                {steps[currentStep]?.type === 'interactive' && (
                  <>
                    {steps[currentStep].content.shapeType ? (
                      <GeometryCanvas
                        shapeType={steps[currentStep].content.shapeType}
                        onComplete={handleStepComplete}
                      />
                    ) : (
                      <div className="text-center py-12">
                        <div className="text-6xl mb-4">🎮</div>
                        <p className="text-gray-600 mb-6">
                          交互组件加载中...
                        </p>
                        <button
                          onClick={handleStepComplete}
                          className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:opacity-90 transition-all"
                        >
                          完成互动
                        </button>
                      </div>
                    )}
                  </>
                )}

                {steps[currentStep]?.type === 'quiz' && (
                  <div className="space-y-8">
                    {steps[currentStep].content.questions.map((question: Question, index: number) => (
                      <div key={question.id} className={index > 0 ? 'pt-8 border-t-2 border-gray-100' : ''}>
                        <Quiz
                          question={question.question}
                          options={question.options}
                          onAnswer={(isCorrect) => {
                            handleQuizAnswer(isCorrect)
                            if (index === steps[currentStep].content.questions.length - 1) {
                              setTimeout(handleStepComplete, 1500)
                            }
                          }}
                          explanation={question.explanation}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 底部操作 */}
              <div className="flex justify-center mt-8">
                <button
                  onClick={handleStepComplete}
                  className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:opacity-90 transition-all shadow-lg hover:shadow-xl"
                >
                  {currentStep < steps.length - 1 ? '下一步 →' : '完成学习 🎉'}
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
              <div className="bg-white rounded-3xl shadow-xl p-8 max-w-2xl mx-auto">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200 }}
                  className="text-8xl mb-6"
                >
                  🎉
                </motion.div>

                <h2 className="text-3xl font-bold text-gray-800 mb-4">
                  恭喜完成学习！
                </h2>

                <p className="text-gray-600 mb-8">
                  你已经掌握了「{content.explanation.substring(0, 20)}...」的相关知识
                </p>

                {/* 成绩统计 */}
                <div className="grid grid-cols-3 gap-4 mb-8">
                  <div className="bg-purple-50 rounded-2xl p-4">
                    <div className="text-3xl font-bold text-purple-600">
                      {steps.filter(s => s.completed).length}
                    </div>
                    <div className="text-sm text-gray-600">完成步骤</div>
                  </div>
                  <div className="bg-green-50 rounded-2xl p-4">
                    <div className="text-3xl font-bold text-green-600">
                      {score}/{totalQuestions}
                    </div>
                    <div className="text-sm text-gray-600">测验得分</div>
                  </div>
                  <div className="bg-blue-50 rounded-2xl p-4">
                    <div className="text-3xl font-bold text-blue-600">
                      {totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0}%
                    </div>
                    <div className="text-sm text-gray-600">正确率</div>
                  </div>
                </div>

                {/* 评价 */}
                <div className="mb-8">
                  {score === totalQuestions ? (
                    <div className="bg-green-100 text-green-800 rounded-2xl p-4">
                      <span className="text-2xl mr-2">🏆</span>
                      太棒了！全部答对，你是学习小能手！
                    </div>
                  ) : score >= totalQuestions * 0.8 ? (
                    <div className="bg-blue-100 text-blue-800 rounded-2xl p-4">
                      <span className="text-2xl mr-2">👍</span>
                      很好！继续保持，你会更棒！
                    </div>
                  ) : (
                    <div className="bg-yellow-100 text-yellow-800 rounded-2xl p-4">
                      <span className="text-2xl mr-2">💪</span>
                      继续加油！多练习几次就能掌握！
                    </div>
                  )}
                </div>

                {/* 操作按钮 */}
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={handleRetry}
                    className="px-6 py-3 bg-gray-100 text-gray-700 font-semibold rounded-full hover:bg-gray-200 transition-all"
                  >
                    🔄 重新学习
                  </button>
                  <button
                    onClick={onReset}
                    className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:opacity-90 transition-all"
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
      <div className="fixed bottom-4 right-4 z-50">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl p-4 max-w-xs"
        >
          <div className="flex items-start gap-3">
            <div className="text-2xl">💡</div>
            <div>
              <div className="font-bold text-gray-800 mb-1">学习小贴士</div>
              <p className="text-sm text-gray-600">
                {currentStep === 0 && '认真观看视频，注意关键知识点'}
                {currentStep === 1 && '动手操作，拖动图形观察变化'}
                {currentStep === 2 && '仔细思考，答对有奖励哦！'}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}