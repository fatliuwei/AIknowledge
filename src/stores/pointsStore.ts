import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { 
  UserPoints, 
  PointsAction, 
  PointsRecord, 
  POINTS_CONFIG, 
  Achievement,
  ACHIEVEMENTS 
} from '@/types/points'

// 获取今日日期字符串
const getTodayDate = (): string => {
  return new Date().toISOString().split('T')[0]
}

// 计算连续学习天数
const calculateStreak = (lastLoginDate: string, currentStreak: number): number => {
  const today = getTodayDate()
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = yesterday.toISOString().split('T')[0]
  
  if (lastLoginDate === today) {
    // 今天已登录，保持当前连续天数
    return currentStreak
  } else if (lastLoginDate === yesterdayStr) {
    // 昨天登录了，连续天数+1
    return currentStreak + 1
  } else {
    // 中断了，连续天数重置为1
    return 1
  }
}

interface PointsStore {
  // 状态
  userPoints: UserPoints
  achievements: Achievement[]
  unlockedAchievements: string[]  // 已解锁的成就ID列表
  
  // 动作
  addPoints: (action: PointsAction, description: string) => void
  checkAndUnlockAchievements: () => Achievement[]
  resetTodayPoints: () => void
  initializeAchievements: () => void
  getPointsSummary: () => { totalPoints: number; achievements: number }
}

const initialUserPoints: UserPoints = {
  totalPoints: 0,
  currentStreak: 0,
  longestStreak: 0,
  lastLoginDate: '',
  todayPoints: 0,
  totalLearningDays: 0,
  records: [],
}

export const usePointsStore = create<PointsStore>()(
  persist(
    (set, get) => ({
      userPoints: initialUserPoints,
      achievements: [],
      unlockedAchievements: [],

      // 添加积分
      addPoints: (action: PointsAction, description: string) => {
        const points = POINTS_CONFIG[action]
        const today = getTodayDate()
        const { userPoints } = get()
        
        // 检查是否是今天第一次获得积分（增加学习天数）
        let newLearningDays = userPoints.totalLearningDays
        let newStreak = userPoints.currentStreak
        
        if (action === 'complete_learning') {
          // 完成学习时检查是否需要更新连续天数
          if (userPoints.lastLoginDate !== today) {
            newStreak = calculateStreak(userPoints.lastLoginDate, userPoints.currentStreak)
            newLearningDays = userPoints.totalLearningDays + 1
          }
        }

        // 更新积分记录
        const newRecord: PointsRecord = {
          id: Date.now().toString(),
          action,
          points,
          description,
          timestamp: Date.now(),
        }

        // 更新今日积分（如果是新的一天）
        let newTodayPoints = userPoints.todayPoints
        if (userPoints.lastLoginDate !== today) {
          newTodayPoints = points
        } else {
          newTodayPoints = userPoints.todayPoints + points
        }

        const newTotalPoints = userPoints.totalPoints + points

        set({
          userPoints: {
            ...userPoints,
            totalPoints: newTotalPoints,
            currentStreak: newStreak,
            longestStreak: Math.max(userPoints.longestStreak, newStreak),
            lastLoginDate: today,
            todayPoints: newTodayPoints,
            totalLearningDays: newLearningDays,
            records: [newRecord, ...userPoints.records].slice(0, 100),  // 保留最近100条记录
          },
        })

        // 检查是否解锁成就
        const newAchievements = get().checkAndUnlockAchievements()
        
        return newAchievements
      },

      // 检查并解锁成就
      checkAndUnlockAchievements: (): Achievement[] => {
        const { userPoints, achievements } = get()
        const today = getTodayDate()
        
        // 初始化成就列表（如果为空）
        if (achievements.length === 0) {
          get().initializeAchievements()
        }

        const newlyUnlocked: Achievement[] = []
        
        // 检查每个成就
        ACHIEVEMENTS.forEach((achievement) => {
          const currentAchievement = achievements.find(a => a.id === achievement.id)
          if (currentAchievement && !currentAchievement.unlocked) {
            let shouldUnlock = false

            switch (achievement.type) {
              case 'learning_count':
                shouldUnlock = userPoints.totalLearningDays >= achievement.requirement
                break
              case 'streak':
                shouldUnlock = userPoints.currentStreak >= achievement.requirement
                break
              case 'points':
                shouldUnlock = userPoints.totalPoints >= achievement.requirement
                break
            }

            if (shouldUnlock) {
              // 解锁成就
              const updatedAchievements = achievements.map(a => 
                a.id === achievement.id 
                  ? { ...a, unlocked: true, unlockedAt: Date.now() }
                  : a
              )
              
              newlyUnlocked.push({
                ...achievement,
                unlocked: true,
                unlockedAt: Date.now(),
              })

              // 添加成就积分
              const currentPoints = get().userPoints
              const achievementPointsRecord: PointsRecord = {
                id: Date.now().toString(),
                action: 'achievement',
                points: POINTS_CONFIG.achievement,
                description: `解锁成就: ${achievement.name}`,
                timestamp: Date.now(),
              }
              set({
                achievements: updatedAchievements,
                userPoints: {
                  ...currentPoints,
                  totalPoints: currentPoints.totalPoints + POINTS_CONFIG.achievement,
                  records: [achievementPointsRecord, ...currentPoints.records].slice(0, 100),
                },
                unlockedAchievements: [...get().unlockedAchievements, achievement.id],
              })
            }
          }
        })

        return newlyUnlocked
      },

      // 重置今日积分（如果日期变化）
      resetTodayPoints: () => {
        const today = getTodayDate()
        const { userPoints } = get()
        
        if (userPoints.lastLoginDate !== today) {
          // 新的一天，检查连续学习
          const newStreak = calculateStreak(userPoints.lastLoginDate, userPoints.currentStreak)
          
          set({
            userPoints: {
              ...userPoints,
              todayPoints: 0,
              lastLoginDate: today,
              currentStreak: newStreak,
            },
          })
        }
      },

      // 初始化成就
      initializeAchievements: () => {
        const { unlockedAchievements } = get()
        
        const initializedAchievements: Achievement[] = ACHIEVEMENTS.map(a => ({
          ...a,
          unlocked: unlockedAchievements.includes(a.id),
          unlockedAt: undefined,
        }))

        set({ achievements: initializedAchievements })
      },

      // 获取积分摘要
      getPointsSummary: () => {
        const { userPoints, achievements } = get()
        return {
          totalPoints: userPoints.totalPoints,
          achievements: achievements.filter(a => a.unlocked).length,
        }
      },
    }),
    {
      name: 'knowledge-points-storage',
    }
  )
)
