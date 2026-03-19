'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 复习阶段
export interface ReviewStage {
  stage1: boolean  // 10分钟后
  stage2: boolean  // 当天睡前
  stage3: boolean  // 第2天
  stage4: boolean  // 第7天
}

// 复习任务
export interface ReviewTask {
  id: string
  knowledgePoint: string
  completedAt: number  // 完成学习的时间戳
  reviewStages: ReviewStage
  reviewCount: number
  lastNotifiedStage?: number  // 最后通知的阶段
}

// 复习提醒Store
interface ReviewStore {
  // 复习任务列表
  reviewTasks: ReviewTask[]
  // 待复习数量
  pendingReviewCount: number
  
  // 添加复习任务
  addReviewTask: (knowledgePoint: string) => void
  
  // 标记复习完成
  markReviewComplete: (taskId: string, stage: keyof ReviewStage) => void
  
  // 检查并发送提醒
  checkAndNotify: () => void
  
  // 获取待复习数量
  getPendingCount: () => number
  
  // 清除已完成的任务
  clearCompletedTasks: () => void
}

// 获取今天睡前时间（晚上9点）
function getTodayBedtime(): number {
  const now = new Date()
  const bedtime = new Date(now)
  bedtime.setHours(21, 0, 0, 0)
  
  // 如果已经过了睡前时间，计算明天的
  if (now.getTime() > bedtime.getTime()) {
    bedtime.setDate(bedtime.getDate() + 1)
  }
  
  return bedtime.getTime() - now.getTime()
}

// 复习阶段时间配置（毫秒）
const REVIEW_STAGES = {
  stage1: 10 * 60 * 1000,       // 10分钟
  stage2: getTodayBedtime(),    // 当天睡前
  stage3: 2 * 24 * 60 * 60 * 1000, // 第2天
  stage4: 7 * 24 * 60 * 60 * 1000, // 第7天
}

// 生成唯一ID
function generateId(): string {
  return `review_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// 浏览器通知
function sendBrowserNotification(title: string, body: string) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      body,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
    })
  }
}

export const useReviewStore = create<ReviewStore>()(
  persist(
    (set, get) => ({
      reviewTasks: [],
      pendingReviewCount: 0,

      addReviewTask: (knowledgePoint: string) => {
        const newTask: ReviewTask = {
          id: generateId(),
          knowledgePoint,
          completedAt: Date.now(),
          reviewStages: {
            stage1: false,
            stage2: false,
            stage3: false,
            stage4: false,
          },
          reviewCount: 0,
        }

        set((state) => ({
          reviewTasks: [...state.reviewTasks, newTask],
        }))

        // 立即检查一次
        get().checkAndNotify()
      },

      markReviewComplete: (taskId: string, stage: keyof ReviewStage) => {
        set((state) => ({
          reviewTasks: state.reviewTasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  reviewStages: { ...task.reviewStages, [stage]: true },
                  reviewCount: task.reviewCount + 1,
                  lastNotifiedStage: task.lastNotifiedStage || 0,
                }
              : task
          ),
        }))

        // 重新计算待复习数量
        get().getPendingCount()
      },

      checkAndNotify: () => {
        const state = get()
        const now = Date.now()

        state.reviewTasks.forEach((task) => {
          const elapsed = now - task.completedAt

          // 检查每个阶段
          const stages: { key: keyof ReviewStage; time: number; message: string }[] = [
            { key: 'stage1', time: REVIEW_STAGES.stage1, message: '趁热打铁！回忆一下刚才学的知识点' },
            { key: 'stage2', time: REVIEW_STAGES.stage2, message: '睡前复习一下，记得更牢！' },
            { key: 'stage3', time: REVIEW_STAGES.stage3, message: '昨天学的知识还记得吗？复习一下' },
            { key: 'stage4', time: REVIEW_STAGES.stage4, message: '一周没复习了，来个总回顾吧！' },
          ]

          stages.forEach((stage, index) => {
            if (!task.reviewStages[stage.key] && elapsed >= stage.time) {
              // 发送浏览器通知
              sendBrowserNotification('🔔 复习提醒', stage.message)
              
              // 更新最后通知的阶段
              if (task.lastNotifiedStage !== undefined && task.lastNotifiedStage < index + 1) {
                set((state) => ({
                  reviewTasks: state.reviewTasks.map((t) =>
                    t.id === task.id ? { ...t, lastNotifiedStage: index + 1 } : t
                  ),
                }))
              }
            }
          })
        })

        // 更新待复习数量
        get().getPendingCount()
      },

      getPendingCount: () => {
        const state = get()
        const now = Date.now()
        let count = 0

        state.reviewTasks.forEach((task) => {
          const elapsed = now - task.completedAt

          if (!task.reviewStages.stage1 && elapsed >= REVIEW_STAGES.stage1) count++
          if (!task.reviewStages.stage2 && elapsed >= REVIEW_STAGES.stage2) count++
          if (!task.reviewStages.stage3 && elapsed >= REVIEW_STAGES.stage3) count++
          if (!task.reviewStages.stage4 && elapsed >= REVIEW_STAGES.stage4) count++
        })

        set({ pendingReviewCount: count })
        return count
      },

      clearCompletedTasks: () => {
        set((state) => ({
          reviewTasks: state.reviewTasks.filter((task) => {
            // 保留未完成所有阶段的任务
            return !Object.values(task.reviewStages).every(Boolean)
          }),
        }))
        get().getPendingCount()
      },
    }),
    {
      name: 'review-storage',
    }
  )
)

// 启动定时检查
if (typeof window !== 'undefined') {
  // 每分钟检查一次
  setInterval(() => {
    useReviewStore.getState().checkAndNotify()
  }, 60 * 1000)

  // 页面加载时也检查一次
  setTimeout(() => {
    useReviewStore.getState().checkAndNotify()
    useReviewStore.getState().getPendingCount()
  }, 2000)
}
