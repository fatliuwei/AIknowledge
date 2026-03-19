'use client'

import { motion } from 'framer-motion'
import soundManager from '@/lib/sounds'

interface ConceptExplanationProps {
  // AI生成的趣味讲解
  explanation: string
  // 生活化类比
  analogy: string
  // 完成复述的回调
  onComplete: () => void
}

export default function ConceptExplanation({
  explanation,
  analogy,
  onComplete,
}: ConceptExplanationProps) {
  
  const handleConfirm = () => {
    soundManager.playSound('success')
    onComplete()
  }

  return (
    <div className="space-y-6">
      {/* 标题 */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full text-white font-bold mb-4">
          <span>🎤</span>
          <span>趣味讲解</span>
        </div>
        <p className="text-gray-500 text-sm">用简单有趣的方式理解这个知识点</p>
      </motion.div>

      {/* AI讲解 */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 shadow-lg"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center text-2xl flex-shrink-0">
            🤖
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
              <span>📖</span>
              AI趣味讲解
            </h3>
            <div className="prose prose-green max-w-none">
              <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                {explanation}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 生活化类比 */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-gradient-to-br from-orange-50 to-yellow-50 rounded-2xl p-6 shadow-lg"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-yellow-500 rounded-full flex items-center justify-center text-2xl flex-shrink-0">
            🌟
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
              <span>🎯</span>
              生活中的类比
            </h3>
            <div className="prose prose-orange max-w-none">
              <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                {analogy}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 动画演示区域（可选） */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white rounded-2xl p-6 shadow-lg border-2 border-dashed border-gray-300"
      >
        <div className="text-center">
          <div className="text-4xl mb-2">🎬</div>
          <p className="text-gray-500 text-sm">动画演示区域</p>
          <p className="text-gray-400 text-xs mt-1">（可选：插入趣味动画帮助理解）</p>
        </div>
      </motion.div>

      {/* 确认按钮 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-center pt-4"
      >
        <p className="text-gray-500 mb-4">能用自己的话复述一遍吗？</p>
        <button
          onClick={handleConfirm}
          className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold rounded-full hover:opacity-90 transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          ✅ 理解了，继续 →
        </button>
      </motion.div>
    </div>
  )
}
