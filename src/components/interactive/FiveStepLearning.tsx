'use client'

import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import KnowledgeSkeleton from './KnowledgeSkeleton'
import ConceptExplanation from './ConceptExplanation'
import KnowledgeExample from './KnowledgeExample'
import MinimalQuiz from './MinimalQuiz'
import { useReviewStore } from '@/stores/reviewStore'
import { usePointsStore } from '@/stores/pointsStore'

// 学习步骤
type LearningStep = 'skeleton' | 'explanation' | 'example' | 'quiz' | 'complete'

// AI生成的学习内容
interface LearningContent {
  // 骨架定义
  definition: string
  purpose: string
  relatedTopics: string[]
  
  // 复述讲解
  explanation: string
  analogy: string
  
  // 典型例子
  example: string
  exampleType: 'formula' | 'concept' | 'method'
  
  // 小测题目
  question: string
  options: { id: string; text: string; isCorrect: boolean }[]
  quizExplanation: string
}

interface FiveStepLearningProps {
  // 知识点名称
  knowledgePoint: string
  // AI生成的内容（可选，如果不提供则显示加载状态）
  content?: LearningContent
  // 学习完成回调
  onComplete?: () => void
  // 重新学习回调
  onRestart?: () => void
}

// 根据知识点动态生成内容（临时方案）
function generateContentForKnowledgePoint(knowledgePoint: string): LearningContent {
  const point = knowledgePoint.trim()
  
  return {
    definition: `${point}是一个重要的知识点，它描述了相关概念和基本原理。`,
    purpose: `帮助理解${point}的核心内容，掌握相关技能和方法。`,
    relatedTopics: ['基础知识', '相关概念', '实际应用'],
    explanation: `让我们一起来学习${point}！\n\n这个知识点在我们的日常生活和学习中都非常重要。理解它可以帮助我们更好地掌握相关技能。`,
    analogy: `就像我们学习骑自行车一样，需要先掌握平衡，然后才能骑得更稳。学习${point}也是一样的道理，从基础开始，逐步深入。`,
    example: `举例来说，如果我们想要应用${point}来解决实际问题，可以按照以下步骤：\n\n1. 首先理解基本概念\n2. 掌握核心原理\n3. 练习实际应用\n4. 总结经验教训`,
    exampleType: 'concept' as const,
    question: `关于${point}，以下哪个说法是正确的？`,
    options: [
      { id: 'a', text: '它是学习和理解的基础', isCorrect: true },
      { id: 'b', text: '它不需要任何基础', isCorrect: false },
      { id: 'c', text: '它只存在于书本中', isCorrect: false },
      { id: 'd', text: '它不需要练习', isCorrect: false },
    ],
    quizExplanation: `正确答案是A。${point}是学习的基础，只有掌握了基础概念，才能更好地理解和应用。`,
  }
}

export default function FiveStepLearning({
  knowledgePoint,
  content,
  onComplete,
  onRestart,
}: FiveStepLearningProps) {
  const [currentStep, setCurrentStep] = useState<LearningStep>('skeleton')
  const [learningContent, setLearningContent] = useState<LearningContent | null>(null)
  const [loading, setLoading] = useState(true)
  const [quizCorrect, setQuizCorrect] = useState(false)
  
  const addReviewTask = useReviewStore((state) => state.addReviewTask)
  const addPoints = usePointsStore((state) => state.addPoints)
  
  // 从知识库获取内容
  useEffect(() => {
    const fetchKnowledgeContent = async () => {
      setLoading(true)
      
      try {
        // 先从知识库搜索
        const response = await fetch(`/api/admin/knowledge?keyword=${encodeURIComponent(knowledgePoint)}`)
        const result = await response.json()
        
        if (result.success && result.data && result.data.length > 0) {
          // 找到匹配的知识点
          const point = result.data.find((p: any) => 
            p.name.includes(knowledgePoint) || 
            knowledgePoint.includes(p.name)
          )
          
          if (point && point.status === 'published') {
            // 使用知识库中的内容
            const converted: LearningContent = {
              definition: point.skeleton?.definition || `${knowledgePoint}是一个重要的知识点`,
              purpose: point.skeleton?.purpose || `帮助理解和掌握${knowledgePoint}的核心内容`,
              relatedTopics: point.skeleton?.relatedTopics || ['基础知识', '相关概念', '实际应用'],
              explanation: point.explanation?.content || `让我们一起来学习${knowledgePoint}！`,
              analogy: point.explanation?.analogy || `就像学习其他知识一样，理解${knowledgePoint}需要循序渐进。`,
              example: point.example?.content || `通过练习来巩固对${knowledgePoint}的理解`,
              exampleType: point.example?.type || 'concept',
              question: point.quiz?.questions?.[0]?.question || `关于${knowledgePoint}，你理解了多少？`,
              options: point.quiz?.questions?.[0]?.options || [
                { id: 'a', text: '理解了基本概念', isCorrect: true },
                { id: 'b', text: '还需要更多练习', isCorrect: false },
                { id: 'c', text: '完全不懂', isCorrect: false },
                { id: 'd', text: '已经掌握了', isCorrect: false },
              ],
              quizExplanation: point.quiz?.questions?.[0]?.explanation || `通过学习${knowledgePoint}来加深理解`,
            }
            
            setLearningContent(converted)
            setLoading(false)
            return
          }
        }
        
        // 知识库没有，尝试调用AI API
        const aiResponse = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ knowledgePoint }),
        })
        
        const aiResult = await aiResponse.json()
        
        if (aiResult.success && aiResult.data) {
          const apiData = aiResult.data
          const converted: LearningContent = {
            definition: apiData.explanation?.substring(0, 200) || `${knowledgePoint}是一个重要的知识点`,
            purpose: `帮助理解和掌握${knowledgePoint}的核心内容`,
            relatedTopics: ['基础知识', '相关概念', '实际应用'],
            explanation: apiData.explanation || `让我们一起来学习${knowledgePoint}！`,
            analogy: `就像学习其他知识一样，理解${knowledgePoint}需要循序渐进，从简单到复杂。`,
            example: apiData.questions?.[0]?.explanation || `通过练习来巩固对${knowledgePoint}的理解`,
            exampleType: 'concept',
            question: apiData.questions?.[0]?.question || `关于${knowledgePoint}，你理解了多少？`,
            options: apiData.questions?.[0]?.options || [
              { id: 'a', text: '理解了基本概念', isCorrect: true },
              { id: 'b', text: '还需要更多练习', isCorrect: false },
              { id: 'c', text: '完全不懂', isCorrect: false },
              { id: 'd', text: '已经掌握了', isCorrect: false },
            ],
            quizExplanation: apiData.questions?.[0]?.explanation || `通过学习${knowledgePoint}来加深理解`,
          }
          
          setLearningContent(converted)
        } else {
          setLearningContent(generateContentForKnowledgePoint(knowledgePoint))
        }
      } catch (error) {
        console.error('获取内容失败:', error)
        setLearningContent(generateContentForKnowledgePoint(knowledgePoint))
      } finally {
        setLoading(false)
      }
    }
    
    fetchKnowledgeContent()
  }, [knowledgePoint])
  
  // 步骤完成处理
  const handleStepComplete = (step: LearningStep, isCorrect?: boolean) => {
    switch (step) {
      case 'skeleton':
        setCurrentStep('explanation')
        break
      case 'explanation':
        setCurrentStep('example')
        break
      case 'example':
        setCurrentStep('quiz')
        break
      case 'quiz':
        setCurrentStep('complete')
        setQuizCorrect(isCorrect || false)
        // 添加复习任务
        addReviewTask(knowledgePoint)
        // 完成学习奖励积分
        addPoints('complete_learning', `完成学习：${knowledgePoint}`)
        if (isCorrect) {
          addPoints('perfect_score', '满分完成学习')
        }
        onComplete?.()
        break
    }
  }
  
  // 重新学习
  const handleRestart = () => {
    setCurrentStep('skeleton')
    setQuizCorrect(false)
    onRestart?.()
  }
  
  // 步骤指示器
  const steps = [
    { key: 'skeleton', icon: '🦴', label: '骨架', color: 'blue' },
    { key: 'explanation', icon: '🎤', label: '复述', color: 'green' },
    { key: 'example', icon: '📝', label: '例子', color: 'purple' },
    { key: 'quiz', icon: '✏️', label: '测试', color: 'orange' },
  ]
  
  const getCurrentStepIndex = () => {
    return steps.findIndex(s => s.key === currentStep)
  }
  
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">AI正在生成学习内容...</p>
        </div>
      </div>
    )
  }
  
  if (!learningContent) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">无法加载学习内容</p>
      </div>
    )
  }
  
  // 完成页面
  if (currentStep === 'complete') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-12"
      >
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">学习完成！</h2>
        <p className="text-gray-600 mb-8">
          你已经完成了「{knowledgePoint}」的五步学习
        </p>
        
        {/* 复习提醒卡片 */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 max-w-md mx-auto mb-8">
          <div className="text-3xl mb-3">⏰</div>
          <h3 className="font-bold text-gray-800 mb-2">记得复习哦！</h3>
          <p className="text-gray-600 text-sm mb-4">
            根据遗忘曲线，建议在以下时间点复习：
          </p>
          <div className="flex justify-center gap-2 flex-wrap">
            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">10分钟后</span>
            <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">睡前</span>
            <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">第2天</span>
            <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm">第7天</span>
          </div>
        </div>
        
        <button
          onClick={handleRestart}
          className="px-6 py-3 bg-gray-100 text-gray-700 font-medium rounded-full hover:bg-gray-200 transition-colors"
        >
          🔄 重新开始
        </button>
      </motion.div>
    )
  }
  
  return (
    <div className="five-step-learning space-y-6">
      {/* 步骤指示器 */}
      <div className="flex items-center justify-center gap-2 mb-8">
        {steps.map((step, index) => {
          const isActive = index === getCurrentStepIndex()
          const isCompleted = index < getCurrentStepIndex()
          
          return (
            <div key={step.key} className="flex items-center">
              <div
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all
                  ${isActive ? `bg-${step.color}-500 text-white` : ''}
                  ${isCompleted ? 'bg-green-500 text-white' : ''}
                  ${!isActive && !isCompleted ? 'bg-gray-100 text-gray-400' : ''}
                `}
              >
                <span>{step.icon}</span>
                <span className="hidden sm:inline">{step.label}</span>
              </div>
              {index < steps.length - 1 && (
                <div className={`w-8 h-0.5 mx-2 ${isCompleted ? 'bg-green-500' : 'bg-gray-200'}`} />
              )}
            </div>
          )
        })}
      </div>
      
      {/* 步骤内容 */}
      <AnimatePresence mode="wait">
        {currentStep === 'skeleton' && (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <KnowledgeSkeleton
              definition={learningContent.definition}
              purpose={learningContent.purpose}
              relatedTopics={learningContent.relatedTopics}
              onComplete={() => handleStepComplete('skeleton')}
            />
          </motion.div>
        )}
        
        {currentStep === 'explanation' && (
          <motion.div
            key="explanation"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <ConceptExplanation
              explanation={learningContent.explanation}
              analogy={learningContent.analogy}
              onComplete={() => handleStepComplete('explanation')}
            />
          </motion.div>
        )}
        
        {currentStep === 'example' && (
          <motion.div
            key="example"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <KnowledgeExample
              example={learningContent.example}
              exampleType={learningContent.exampleType}
              onComplete={() => handleStepComplete('example')}
            />
          </motion.div>
        )}
        
        {currentStep === 'quiz' && (
          <motion.div
            key="quiz"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <MinimalQuiz
              question={learningContent.question}
              options={learningContent.options}
              explanation={learningContent.quizExplanation}
              onComplete={(isCorrect) => handleStepComplete('quiz', isCorrect)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
