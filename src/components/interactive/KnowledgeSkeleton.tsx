'use client'

import { motion } from 'framer-motion'
import soundManager from '@/lib/sounds'

interface KnowledgeSkeletonProps {
  // 是什么 - 一句话定义
  definition: string
  // 有什么用 - 解决什么问题
  purpose: string
  // 和谁有关 - 相关知识点
  relatedTopics: string[]
  // 完成骨架学习的回调
  onComplete: () => void
}

export default function KnowledgeSkeleton({
  definition,
  purpose,
  relatedTopics,
  onComplete,
}: KnowledgeSkeletonProps) {
  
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
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full text-white font-bold mb-4">
          <span>🦴</span>
          <span>骨架定义</span>
        </div>
        <p className="text-gray-500 text-sm">先抓骨架，30秒建立整体认知</p>
      </motion.div>

      {/* 三个维度卡片 */}
      <div className="space-y-4">
        {/* ① 是什么 */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl p-6 shadow-lg border-l-4 border-blue-500"
        >
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold flex-shrink-0">
              1
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-800 mb-2 flex items-center gap-2">
                <span className="text-xl">📌</span>
                它是什么？
              </h3>
              <p className="text-gray-600 leading-relaxed">
                {definition}
              </p>
            </div>
          </div>
        </motion.div>

        {/* ② 有什么用 */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl p-6 shadow-lg border-l-4 border-green-500"
        >
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold flex-shrink-0">
              2
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-800 mb-2 flex items-center gap-2">
                <span className="text-xl">💡</span>
                它用来干嘛？
              </h3>
              <p className="text-gray-600 leading-relaxed">
                {purpose}
              </p>
            </div>
          </div>
        </motion.div>

        {/* ③ 和谁有关 */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl p-6 shadow-lg border-l-4 border-purple-500"
        >
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold flex-shrink-0">
              3
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-800 mb-2 flex items-center gap-2">
                <span className="text-xl">🔗</span>
                它和谁有关？
              </h3>
              {relatedTopics.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {relatedTopics.map((topic, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium"
                    >
                      ← {topic}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 italic">暂无相关知识点</p>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      {/* 确认按钮 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-center pt-4"
      >
        <p className="text-gray-500 mb-4">理解了这三个问题？</p>
        <button
          onClick={handleConfirm}
          className="px-8 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold rounded-full hover:opacity-90 transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          ✅ 记住骨架了，继续学习 →
        </button>
      </motion.div>
    </div>
  )
}
