'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import soundManager from '@/lib/sounds'
import type { AnimationDemoProps } from '@/types'

type AnimationState = 'idle' | 'playing' | 'paused' | 'completed'

export default function AnimationDemo({ explanation, animationType, onComplete }: AnimationDemoProps) {
  const [state, setState] = useState<AnimationState>('idle')
  const [currentStep, setCurrentStep] = useState(0)
  const [showExplanation, setShowExplanation] = useState(false)

  // 动画步骤配置
  const getAnimationSteps = () => {
    switch (animationType) {
      case 'water-state':
        return [
          { label: '固态（冰）', emoji: '🧊', temp: '-10°C', color: 'from-blue-200 to-blue-400' },
          { label: '液态（水）', emoji: '💧', temp: '25°C', color: 'from-blue-400 to-blue-600' },
          { label: '气态（水蒸气）', emoji: '💨', temp: '110°C', color: 'from-blue-300 to-white' },
        ]
      case 'photosynthesis':
        return [
          { label: '阳光照射', emoji: '☀️', description: '阳光提供能量' },
          { label: '吸收二氧化碳', emoji: '🌫️', description: '叶子吸收CO₂' },
          { label: '吸收水分', emoji: '💧', description: '根部吸收水分' },
          { label: '产生氧气', emoji: '🌬️', description: '释放氧气' },
        ]
      default:
        return [
          { label: '步骤1', emoji: '1️⃣' },
          { label: '步骤2', emoji: '2️⃣' },
          { label: '步骤3', emoji: '3️⃣' },
        ]
    }
  }

  const steps = getAnimationSteps()

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
      soundManager.playSound('click')
    } else {
      setState('completed')
      soundManager.playSound('success')
      onComplete()
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
      soundManager.playSound('click')
    }
  }

  const handlePlay = () => {
    setState('playing')
    setCurrentStep(0)
    soundManager.playSound('click')

    // 自动播放
    const interval = setInterval(() => {
      setCurrentStep(prev => {
        if (prev < steps.length - 1) {
          soundManager.playSound('click')
          return prev + 1
        } else {
          clearInterval(interval)
          setState('completed')
          soundManager.playSound('success')
          onComplete()
          return prev
        }
      })
    }, 1500)

    return () => clearInterval(interval)
  }

  const handlePause = () => {
    setState('paused')
    soundManager.playSound('click')
  }

  const handleReset = () => {
    setState('idle')
    setCurrentStep(0)
    setShowExplanation(false)
    soundManager.playSound('click')
  }

  const currentStepData = steps[currentStep] as any

  return (
    <div className="space-y-6">
      {/* 动画展示区 */}
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl p-8 shadow-xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.2 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center justify-center min-h-[300px]"
          >
            {/* 主要动画元素 */}
            <motion.div
              animate={{
                scale: [1, 1.1, 1],
                rotate: animationType === 'water-state' && currentStep === 2 ? [0, 10, -10, 0] : 0,
              }}
              transition={{
                scale: { duration: 2, repeat: Infinity },
                rotate: { duration: 3, repeat: Infinity },
              }}
              className={`
                relative rounded-full flex items-center justify-center
                ${animationType === 'water-state' && currentStepData.color
                  ? `bg-gradient-to-br ${currentStepData.color}`
                  : 'bg-gradient-to-br from-purple-400 to-pink-400'}
              `}
              style={{
                width: animationType === 'water-state' ? '180px' : '200px',
                height: animationType === 'water-state' ? '180px' : '200px',
              }}
            >
              <span className="text-8xl">{currentStepData.emoji}</span>
            </motion.div>

            {/* 步骤标签 */}
            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="mt-6 text-center"
            >
              <div className="bg-white px-6 py-3 rounded-full shadow-md">
                <span className="text-2xl font-bold text-purple-700">{currentStepData.label}</span>
              </div>

              {currentStepData.temp && (
                <div className="mt-3 text-xl text-gray-600">
                  温度：{currentStepData.temp}
                </div>
              )}

              {currentStepData.description && showExplanation && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-4 p-4 bg-white rounded-xl text-gray-700"
                >
                  {currentStepData.description}
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        </AnimatePresence>

        {/* 进度指示器 */}
        <div className="flex justify-center gap-2 mt-6">
          {steps.map((_, index) => (
            <motion.div
              key={index}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className={`
                w-4 h-4 rounded-full transition-all duration-300
                ${index <= currentStep ? 'bg-purple-500' : 'bg-purple-200'}
              `}
            />
          ))}
        </div>

        {/* 步骤进度 */}
        <div className="text-center mt-4 text-gray-600">
          步骤 {currentStep + 1} / {steps.length}
        </div>
      </div>

      {/* 控制按钮 */}
      <div className="flex flex-wrap justify-center gap-3 mt-6">
        {state === 'idle' ? (
          <>
            <button
              onClick={handlePlay}
              onMouseEnter={() => soundManager.playSound('hover')}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full font-semibold hover:opacity-90 transition-all shadow-lg"
            >
              <span>▶️</span>
              <span>自动播放</span>
            </button>
            <button
              onClick={() => setShowExplanation(!showExplanation)}
              onMouseEnter={() => soundManager.playSound('hover')}
              className="px-6 py-3 bg-white text-gray-700 rounded-full hover:bg-gray-100 transition-all shadow-md"
            >
              {showExplanation ? '隐藏' : '显示'}说明
            </button>
          </>
        ) : (
          <>
            <button
              onClick={handlePrevious}
              disabled={currentStep === 0 || state === 'playing'}
              onMouseEnter={() => soundManager.playSound('hover')}
              className="flex items-center gap-2 px-6 py-3 bg-white text-gray-700 rounded-full hover:bg-gray-100 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>◀️</span>
              <span>上一步</span>
            </button>
            <button
              onClick={handleNext}
              onMouseEnter={() => soundManager.playSound('hover')}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full font-semibold hover:opacity-90 transition-all shadow-lg"
            >
              <span>{currentStep === steps.length - 1 ? '完成' : '下一步'}</span>
              <span>▶️</span>
            </button>
            <button
              onClick={handleReset}
              onMouseEnter={() => soundManager.playSound('hover')}
              className="px-6 py-3 bg-white text-gray-700 rounded-full hover:bg-gray-100 transition-all shadow-md"
            >
              🔄 重置
            </button>
          </>
        )}
      </div>

      {/* 完成提示 */}
      <AnimatePresence>
        {state === 'completed' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-6"
          >
            <div className="inline-flex items-center gap-3 bg-green-500 text-white px-8 py-4 rounded-full text-2xl font-bold shadow-xl">
              <span>🎉</span>
              <span>演示完成！</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
