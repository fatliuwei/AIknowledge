'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import soundManager from '@/lib/sounds'

interface ImageAnnotation {
  id: string
  x: number // 百分比位置
  y: number
  title: string
  description: string
  icon?: string
}

interface ImageExplainerProps {
  imageUrl: string
  title?: string
  description?: string
  annotations?: ImageAnnotation[]
  steps?: {
    id: string
    title: string
    description: string
    highlightArea?: { x: number; y: number; width: number; height: number }
  }[]
  onComplete?: () => void
}

export default function ImageExplainer({
  imageUrl,
  title,
  description,
  annotations = [],
  steps = [],
  onComplete,
}: ImageExplainerProps) {
  const [activeAnnotation, setActiveAnnotation] = useState<string | null>(null)
  const [currentStep, setCurrentStep] = useState(0)
  const [viewMode, setViewMode] = useState<'explore' | 'step'>(steps.length > 0 ? 'step' : 'explore')
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)

  const handleAnnotationClick = (id: string) => {
    setActiveAnnotation(activeAnnotation === id ? null : id)
    soundManager.playSound('click')
  }

  const handleNextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
      soundManager.playSound('click')
    } else {
      soundManager.playSound('success')
      onComplete?.()
    }
  }

  const handlePrevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
      soundManager.playSound('click')
    }
  }

  const currentStepData = steps[currentStep]

  return (
    <div className="space-y-6">
      {/* 标题和控制 */}
      <div className="flex items-center justify-between">
        <div>
          {title && (
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <span>🖼️</span>
              <span>{title}</span>
            </h3>
          )}
          {description && (
            <p className="text-gray-600 mt-1">{description}</p>
          )}
        </div>
        
        {steps.length > 0 && (
          <div className="flex gap-2">
            <button
              onClick={() => {
                setViewMode('explore')
                soundManager.playSound('click')
              }}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                viewMode === 'explore'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              🔍 自由探索
            </button>
            <button
              onClick={() => {
                setViewMode('step')
                setCurrentStep(0)
                soundManager.playSound('click')
              }}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                viewMode === 'step'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              📖 分步讲解
            </button>
          </div>
        )}
      </div>

      {/* 图片展示区 */}
      <div className="relative bg-white rounded-2xl shadow-lg overflow-hidden">
        {/* 加载状态 */}
        {!imageLoaded && !imageError && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              className="text-4xl"
            >
              ⏳
            </motion.div>
          </div>
        )}

        {/* 错误状态 */}
        {imageError && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <div className="text-4xl mb-2">🖼️</div>
              <p className="text-gray-500">图片加载失败</p>
            </div>
          </div>
        )}

        {/* 图片 */}
        <img
          src={imageUrl}
          alt={title || '知识讲解图片'}
          className={`w-full h-auto transition-opacity duration-300 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
        />

        {/* 标注点（自由探索模式） */}
        {viewMode === 'explore' && imageLoaded && annotations.map((annotation) => (
          <motion.div
            key={annotation.id}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute cursor-pointer"
            style={{
              left: `${annotation.x}%`,
              top: `${annotation.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            onClick={() => handleAnnotationClick(annotation.id)}
          >
            {/* 标注点 */}
            <motion.div
              animate={{
                scale: activeAnnotation === annotation.id ? 1.2 : 1,
                boxShadow: activeAnnotation === annotation.id
                  ? '0 0 0 4px rgba(139, 92, 246, 0.3)'
                  : '0 0 0 0px rgba(139, 92, 246, 0)',
              }}
              className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-lg shadow-lg"
            >
              {annotation.icon || '📍'}
            </motion.div>

            {/* 标注信息弹窗 */}
            <AnimatePresence>
              {activeAnnotation === annotation.id && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.9 }}
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-64 bg-white rounded-xl shadow-xl p-4 z-10"
                >
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white transform rotate-45" />
                  <h4 className="font-bold text-gray-800 mb-2">{annotation.title}</h4>
                  <p className="text-sm text-gray-600">{annotation.description}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}

        {/* 高亮区域（分步讲解模式） */}
        {viewMode === 'step' && currentStepData?.highlightArea && imageLoaded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute border-4 border-purple-500 rounded-lg bg-purple-500/10"
            style={{
              left: `${currentStepData.highlightArea.x}%`,
              top: `${currentStepData.highlightArea.y}%`,
              width: `${currentStepData.highlightArea.width}%`,
              height: `${currentStepData.highlightArea.height}%`,
            }}
          />
        )}
      </div>

      {/* 分步讲解控制 */}
      {viewMode === 'step' && steps.length > 0 && (
        <div className="bg-white rounded-2xl shadow-lg p-6">
          {/* 步骤进度 */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-gray-500">
              步骤 {currentStep + 1} / {steps.length}
            </span>
            <div className="flex gap-1">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentStep
                      ? 'bg-purple-600'
                      : index < currentStep
                      ? 'bg-green-500'
                      : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* 步骤内容 */}
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="mb-6"
          >
            <h4 className="text-lg font-bold text-gray-800 mb-2">
              {currentStepData.title}
            </h4>
            <p className="text-gray-600">{currentStepData.description}</p>
          </motion.div>

          {/* 控制按钮 */}
          <div className="flex justify-between">
            <button
              onClick={handlePrevStep}
              disabled={currentStep === 0}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ← 上一步
            </button>
            <button
              onClick={handleNextStep}
              className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:opacity-90 transition-all"
            >
              {currentStep < steps.length - 1 ? '下一步 →' : '完成 ✅'}
            </button>
          </div>
        </div>
      )}

      {/* 标注列表（自由探索模式） */}
      {viewMode === 'explore' && annotations.length > 0 && (
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span>📍</span>
            <span>标注点</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {annotations.map((annotation) => (
              <button
                key={annotation.id}
                onClick={() => handleAnnotationClick(annotation.id)}
                className={`p-3 rounded-xl text-left transition-all ${
                  activeAnnotation === annotation.id
                    ? 'bg-purple-100 border-2 border-purple-300'
                    : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xl">{annotation.icon || '📍'}</span>
                  <span className="font-medium text-gray-800">{annotation.title}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}