'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import soundManager from '@/lib/sounds'
import type { QuizProps } from '@/types'

export default function Quiz({
  question,
  options,
  onAnswer,
  explanation,
}: QuizProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)

  const handleOptionClick = (optionId: string, correct: boolean) => {
    if (showResult) return

    setSelectedId(optionId)
    setShowResult(true)
    setIsCorrect(correct)

    soundManager.playSound(correct ? 'correct' : 'wrong')

    // 答对时播放彩带
    if (correct) {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
      })
    }

    // 通知父组件
    onAnswer(correct)
  }

  const handleReset = () => {
    setSelectedId(null)
    setShowResult(false)
    setIsCorrect(false)
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-xl md:text-2xl font-semibold text-gray-800 leading-relaxed"
      >
        {question}
      </motion.div>

      <div className="space-y-3">
        {options.map((option, index) => {
          const isSelected = selectedId === option.id
          const optionCorrect = option.isCorrect

          let buttonClass = `
            w-full text-left p-4 md:p-5 rounded-2xl border-2
            transition-all duration-300
            flex items-center
          `

          // 根据状态设置样式
          if (showResult) {
            if (optionCorrect) {
              buttonClass += ' border-green-500 bg-green-50 text-green-800'
            } else if (isSelected && !optionCorrect) {
              buttonClass += ' border-red-500 bg-red-50 text-red-800 animate-wrong'
            } else {
              buttonClass += ' border-gray-200 text-gray-400'
            }
          } else {
            buttonClass += ' border-purple-200 hover:border-purple-500 hover:bg-purple-50 hover:scale-[1.02]'
          }

          return (
            <motion.button
              key={option.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => handleOptionClick(option.id, option.isCorrect)}
              disabled={showResult}
              className={buttonClass}
            >
              <span className="w-8 h-8 flex items-center justify-center rounded-full bg-purple-100 text-purple-600 font-bold mr-4">
                {String.fromCharCode(65 + index)}
              </span>
              <span className="flex-1 text-lg md:text-xl">{option.text}</span>

              {showResult && optionCorrect && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="text-2xl ml-2"
                >
                  ✓
                </motion.span>
              )}
            </motion.button>
          )
        })}
      </div>

      <AnimatePresence>
        {showResult && explanation && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`
              p-5 rounded-2xl
              ${isCorrect ? 'bg-blue-50 text-blue-800 border-2 border-blue-200' : 'bg-orange-50 text-orange-800 border-2 border-orange-200'}
            `}
          >
            <div className="flex items-start gap-3">
              <span className="text-2xl">{isCorrect ? '💡' : '📝'}</span>
              <div>
                <span className="font-semibold">{isCorrect ? '太棒了！' : '继续加油！'} </span>
                <span>{explanation}</span>
              </div>
            </div>

            <button
              onClick={handleReset}
              onMouseEnter={() => soundManager.playSound('hover')}
              className="mt-4 px-6 py-2 bg-white rounded-full text-gray-600 hover:bg-gray-100 transition-all shadow-md"
            >
              再来一次
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
