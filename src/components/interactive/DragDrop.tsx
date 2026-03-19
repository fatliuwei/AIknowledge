'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import soundManager from '@/lib/sounds'
import type { DragDropProps, DraggableItem, DropTarget } from '@/types'

export default function DragDrop({ items, targets, onMatch, onComplete }: DragDropProps) {
  const [draggedItem, setDraggedItem] = useState<DraggableItem | null>(null)
  const [matchedItems, setMatchedItems] = useState<Record<string, string>>({})
  const [showSuccess, setShowSuccess] = useState(false)

  const handleDragStart = (item: DraggableItem) => {
    setDraggedItem(item)
    soundManager.playSound('click')
  }

  const handleDragEnd = () => {
    setDraggedItem(null)
  }

  const handleDrop = (targetId: string) => {
    if (!draggedItem || matchedItems[draggedItem.id]) return

    const target = targets.find(t => t.id === targetId)
    if (!target) return

    const isMatch = target.acceptedIds.includes(draggedItem.id)

    if (isMatch) {
      setMatchedItems(prev => ({ ...prev, [draggedItem.id]: targetId }))
      soundManager.playSound('correct')
      onMatch(draggedItem.id, targetId)

      // 检查是否全部匹配完成
      const allMatched = items.every(item => matchedItems[item.id] || item.id === draggedItem.id)
      if (allMatched) {
        setShowSuccess(true)
        soundManager.playSound('success')
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        })
        setTimeout(() => onComplete(), 1500)
      }
    } else {
      soundManager.playSound('wrong')
    }
  }

  const handleReset = () => {
    setMatchedItems({})
    setShowSuccess(false)
  }

  const isMatched = (itemId: string) => !!matchedItems[itemId]

  return (
    <div className="space-y-8">
      {/* 拖拽项区域 */}
      <div>
        <h3 className="text-lg font-bold text-gray-700 mb-4">拖拽下方元素到正确位置：</h3>
        <div className="flex flex-wrap gap-3 justify-center">
          {items.map((item, index) => {
            const itemMatched = isMatched(item.id)
            const targetId = matchedItems[item.id]
            const target = targets.find(t => t.id === targetId)

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                layout
              >
                {itemMatched ? (
                  <motion.div
                    initial={{ scale: 1 }}
                    animate={{ scale: [1, 1.2, 1] }}
                    className="w-24 h-24 flex flex-col items-center justify-center bg-purple-100 rounded-2xl border-2 border-dashed border-purple-300 text-purple-600 font-bold"
                  >
                    <span className="text-3xl mb-1">{item.imageUrl || '📦'}</span>
                    <span className="text-sm">{target?.text}</span>
                  </motion.div>
                ) : (
                  <motion.div
                    draggable
                    onDragStart={() => handleDragStart(item)}
                    onDragEnd={handleDragEnd}
                    className={`
                      w-24 h-24 flex items-center justify-center
                      bg-white rounded-2xl shadow-lg
                      cursor-grab active:cursor-grabbing
                      hover:scale-110 hover:shadow-xl
                      transition-all duration-300
                      border-2 ${draggedItem?.id === item.id ? 'border-purple-500' : 'border-purple-200'}
                    `}
                  >
                    <span className="text-4xl">{item.imageUrl || '📦'}</span>
                    <p className="text-sm text-gray-600 mt-1 px-2 text-center">{item.text}</p>
                  </motion.div>
                )}
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* 放置目标区域 */}
      <div>
        <h3 className="text-lg font-bold text-gray-700 mb-4">目标位置：</h3>
        <div className="flex flex-wrap gap-4 justify-center">
          {targets.map((target, index) => {
            const matchedItemId = Object.entries(matchedItems).find(([_, v]) => v === target.id)?.[0]
            const matchedItem = matchedItemId ? items.find(i => i.id === matchedItemId) : null
            const isHighlighted = draggedItem && target.acceptedIds.includes(draggedItem.id) && target.id !== matchedItems[draggedItem.id]

            return (
              <motion.div
                key={target.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.1 }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(target.id)}
                className={`
                  w-28 h-28 flex flex-col items-center justify-center
                  rounded-2xl transition-all duration-300
                  ${matchedItem ? 'bg-green-100 border-green-500 border-2' : isHighlighted ? 'bg-purple-100 border-purple-500 border-2 border-dashed' : 'bg-gray-50 border-gray-200 border-2'}
                `}
              >
                {matchedItem ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="text-center"
                  >
                    <span className="text-4xl mb-1">{matchedItem.imageUrl || '📦'}</span>
                    <span className="text-sm text-green-700 font-medium">{matchedItem.text}</span>
                  </motion.div>
                ) : (
                  <>
                    <span className="text-4xl mb-1">🎯</span>
                    <span className="text-sm text-gray-600">{target.text}</span>
                  </>
                )}
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* 成功提示 */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="text-center py-6"
          >
            <div className="inline-flex items-center gap-3 bg-green-500 text-white px-8 py-4 rounded-full text-2xl font-bold shadow-xl">
              <span>🎉</span>
              <span>全部正确！</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 重置按钮 */}
      <div className="text-center">
        <button
          onClick={handleReset}
          onMouseEnter={() => soundManager.playSound('hover')}
          className="px-6 py-2 bg-white rounded-full text-gray-600 hover:bg-gray-100 transition-all shadow-md"
        >
          重新开始
        </button>
      </div>
    </div>
  )
}
