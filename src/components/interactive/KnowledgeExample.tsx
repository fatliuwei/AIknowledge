'use client'

import { motion } from 'framer-motion'
import soundManager from '@/lib/sounds'

interface KnowledgeExampleProps {
  // 例子描述
  example: string
  // 例子类型：公式/概念/方法
  exampleType: 'formula' | 'concept' | 'method'
  // 完成例子的回调
  onComplete: () => void
}

export default function KnowledgeExample({
  example,
  exampleType,
  onComplete,
}: KnowledgeExampleProps) {
  
  const getExampleIcon = () => {
    switch (exampleType) {
      case 'formula':
        return '📐'
      case 'concept':
        return '💡'
      case 'method':
        return '🎯'
      default:
        return '📝'
    }
  }

  const getExampleTitle = () => {
    switch (exampleType) {
      case 'formula':
        return '公式举例'
      case 'concept':
        return '概念举例'
      case 'method':
        return '方法举例'
      default:
        return '典型例子'
    }
  }

  const getExampleColor = () => {
    switch (exampleType) {
      case 'formula':
        return 'from-blue-500 to-indigo-500'
      case 'concept':
        return 'from-purple-500 to-pink-500'
      case 'method':
        return 'from-orange-500 to-red-500'
      default:
        return 'from-gray-500 to-gray-600'
    }
  }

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
        <div className={`inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r ${getExampleColor()} rounded-full text-white font-bold mb-4`}>
          <span>{getExampleIcon()}</span>
          <span>{getExampleTitle()}</span>
        </div>
        <p className="text-gray-500 text-sm">一个经典例子，帮你把抽象变具体</p>
      </motion.div>

      {/* 例子卡片 */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl p-8 shadow-lg"
      >
        <div className="flex items-start gap-6">
          <div className={`w-16 h-16 bg-gradient-to-br ${getExampleColor()} rounded-2xl flex items-center justify-center text-3xl flex-shrink-0`}>
            {getExampleIcon()}
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-gray-800 text-xl mb-4">
              典型例子
            </h3>
            <div className="prose max-w-none">
              <p className="text-gray-700 leading-relaxed whitespace-pre-line text-lg">
                {example}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 记忆小贴士 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-yellow-50 rounded-2xl p-6 border-2 border-yellow-200"
      >
        <div className="flex items-start gap-4">
          <div className="text-3xl">💡</div>
          <div>
            <h4 className="font-bold text-yellow-800 mb-2">记忆小贴士</h4>
            <p className="text-yellow-700 text-sm">
              想象这个例子在生活中的场景，把抽象知识绑定到具体事物上，记忆效果翻倍！
            </p>
          </div>
        </div>
      </motion.div>

      {/* 确认按钮 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="text-center pt-4"
      >
        <p className="text-gray-500 mb-4">记住这个例子了吗？</p>
        <button
          onClick={handleConfirm}
          className={`px-8 py-3 bg-gradient-to-r ${getExampleColor()} text-white font-bold rounded-full hover:opacity-90 transition-all shadow-lg hover:shadow-xl transform hover:scale-105`}
        >
          ✅ 记住了，继续 →
        </button>
      </motion.div>
    </div>
  )
}
