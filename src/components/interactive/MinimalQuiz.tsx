'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import soundManager from '@/lib/sounds'
import { usePointsStore } from '@/stores/pointsStore'

interface MinimalQuizProps {
  // 题目
  question: string
  // 选项
  options: { id: string; text: string; isCorrect: boolean }[]
  // 解释
  explanation?: string
  // 完成测验的回调
  onComplete: (isCorrect: boolean) => void
}

export default function MinimalQuiz({
  question,
  options,
  explanation,
  onComplete,
}: MinimalQuizProps) {
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [showResult, setShowResult] = useState(false)
  const addPoints = usePointsStore((state) => state.addPoints)

  const handleAnswer = (optionId: string) => {
    if (showResult) return

    setSelectedAnswer(optionId)
    const isCorrect = options.find(o => o.id === optionId)?.isCorrect || false
    
    // 延迟显示结果，让用户看到选择
    setTimeout(() => {
      setShowResult(true)
      
      if (isCorrect) {
        soundManager.playSound('success')
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        })
        // 答对题目奖励积分
        addPoints('correct_answer', '答对题目')
      } else {
        soundManager.playSound('wrong')
      }
    }, 500)
  }

  const handleNext = () => {
    const isCorrect = options.find(o => o.id === selectedAnswer)?.isCorrect || false
    onComplete(isCorrect)
  }

  const getOptionStyle = (optionId: string) => {
    if (!showResult) {
      return selectedAnswer === optionId
        ? 'border-2 border-purple-500 bg-purple-50'
        : 'border-2 border-gray-200 hover:border-purple-300 hover:bg-gray-50'
    }

    const isSelected = selectedAnswer === optionId
    const isCorrectOption = options.find(o => o.id === optionId)?.isCorrect

    if (isCorrectOption) {
      return 'border-2 border-green-500 bg-green-50'
    }
    if (isSelected && !isCorrectOption) {
      return 'border-2 border-red-500 bg-red-50'
    }
    return 'border-2 border-gray-200 opacity-50'
  }

  return (
    <div className="space-y-6">
      {/* 标题 */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full text-white font-bold mb-4">
          <span>✏️</span>
          <span>最小测试</span>
        </div>
        <p className="text-gray-500 text-sm">只做1道核心题，看看掌握程度</p>
      </motion.div>

      {/* 题目卡片 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl p-8 shadow-lg"
      >
        <div className="text-center mb-8">
          <span className="inline-block px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium mb-4">
            核心题目
          </span>
          <h3 className="text-xl font-bold text-gray-800 leading-relaxed">
            {question}
          </h3>
        </div>

        {/* 选项 */}
        <div className="space-y-3">
          {options.map((option, index) => (
            <motion.button
              key={option.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 * index }}
              onClick={() => handleAnswer(option.id)}
              disabled={showResult}
              className={`w-full p-4 rounded-xl text-left transition-all ${getOptionStyle(option.id)}`}
            >
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center font-bold text-gray-600">
                  {String.fromCharCode(65 + index)}
                </div>
                <span className="font-medium text-gray-700 flex-1">
                  {option.text}
                </span>
                {showResult && option.isCorrect && (
                  <span className="text-green-500 text-xl">✓</span>
                )}
                {showResult && selectedAnswer === option.id && !option.isCorrect && (
                  <span className="text-red-500 text-xl">✗</span>
                )}
              </div>
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* 解释 */}
      <AnimatePresence>
        {showResult && explanation && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-blue-50 rounded-2xl p-6 border-2 border-blue-200"
          >
            <div className="flex items-start gap-4">
              <div className="text-2xl">💡</div>
              <div>
                <h4 className="font-bold text-blue-800 mb-2">解释</h4>
                <p className="text-blue-700">{explanation}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 继续按钮 */}
      <AnimatePresence>
        {showResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center pt-4"
          >
            <button
              onClick={handleNext}
              className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-full hover:opacity-90 transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              {options.find(o => o.id === selectedAnswer)?.isCorrect 
                ? '🎉 太棒了！继续' 
                : '💪 再接再厉，继续'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
