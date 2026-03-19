'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useReviewStore, ReviewTask } from '@/stores/reviewStore'

interface ReviewNotificationProps {
  // 点击回调
  onClick?: () => void
}

export default function ReviewNotification({ onClick }: ReviewNotificationProps) {
  const [showTooltip, setShowTooltip] = useState(false)
  const pendingCount = useReviewStore((state) => state.pendingReviewCount)
  const reviewTasks = useReviewStore((state) => state.reviewTasks)
  
  // 通知权限状态
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')
  
  useEffect(() => {
    // 检查通知权限
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission)
    }
    
    // 初始获取待复习数量
    useReviewStore.getState().getPendingCount()
  }, [])
  
  // 请求通知权限
  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission()
      setNotificationPermission(permission)
    }
  }
  
  // 获取需要复习的任务
  const getPendingTasks = (): ReviewTask[] => {
    const now = Date.now()
    return reviewTasks.filter((task) => {
      const elapsed = now - task.completedAt
      const stages = [
        { key: 'stage1', time: 10 * 60 * 1000 },
        { key: 'stage2', time: getTodayBedtime() },
        { key: 'stage3', time: 2 * 24 * 60 * 60 * 1000 },
        { key: 'stage4', time: 7 * 24 * 60 * 60 * 1000 },
      ]
      
      return stages.some(
        (stage) => !task.reviewStages[stage.key as keyof typeof task.reviewStages] && elapsed >= stage.time
      )
    })
  }
  
  const pendingTasks = getPendingTasks()
  
  // 没有待复习时不显示
  if (pendingTasks.length === 0) {
    return null
  }
  
  return (
    <div className="relative">
      {/* 复习提醒按钮 */}
      <button
        onClick={onClick}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className="relative flex items-center gap-1 px-3 py-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
      >
        <span className="text-lg">🔥</span>
        <span className="font-bold">{pendingTasks.length}</span>
        
        {/* 小红点动画 */}
        <motion.span
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"
        />
      </button>
      
      {/* 提示框 */}
      <AnimatePresence>
        {showTooltip && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-xl border border-gray-200 z-50 overflow-hidden"
          >
            {/* 标题 */}
            <div className="bg-gradient-to-r from-red-500 to-orange-500 px-4 py-3">
              <h3 className="font-bold text-white flex items-center gap-2">
                <span>🔔</span>
                复习提醒
              </h3>
            </div>
            
            {/* 复习列表 */}
            <div className="p-3 max-h-60 overflow-y-auto">
              {pendingTasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 text-sm"
                >
                  <span className="text-lg">📚</span>
                  <span className="font-medium text-gray-800 flex-1 truncate">
                    {task.knowledgePoint}
                  </span>
                </div>
              ))}
              
              {pendingTasks.length > 5 && (
                <p className="text-gray-500 text-xs text-center mt-2">
                  还有 {pendingTasks.length - 5} 个待复习...
                </p>
              )}
            </div>
            
            {/* 通知权限提示 */}
            {notificationPermission !== 'granted' && (
              <div className="px-4 py-3 bg-yellow-50 border-t border-yellow-100">
                <button
                  onClick={requestNotificationPermission}
                  className="text-sm text-yellow-700 hover:text-yellow-900 flex items-center gap-2"
                >
                  <span>🔔</span>
                  开启浏览器通知，不再错过复习
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// 获取今天睡前时间
function getTodayBedtime(): number {
  const now = new Date()
  const bedtime = new Date(now)
  bedtime.setHours(21, 0, 0, 0)
  
  if (now.getTime() > bedtime.getTime()) {
    bedtime.setDate(bedtime.getDate() + 1)
  }
  
  return bedtime.getTime() - now.getTime()
}
