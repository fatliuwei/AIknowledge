// 积分相关类型定义

// 积分记录类型
export type PointsAction = 
  | 'complete_learning'    // 完成学习
  | 'correct_answer'      // 答对题目
  | 'perfect_score'      // 满分
  | 'daily_login'        // 每日登录
  | 'streak_bonus'       // 连击奖励
  | 'achievement'        // 成就解锁

// 积分配置
export const POINTS_CONFIG: Record<PointsAction, number> = {
  complete_learning: 10,    // 完成学习 +10
  correct_answer: 2,       // 答对题目 +2
  perfect_score: 5,         // 满分 +5
  daily_login: 1,          // 每日登录 +1
  streak_bonus: 3,         // 连击奖励 +3
  achievement: 20,         // 成就解锁 +20
}

// 积分记录
export interface PointsRecord {
  id: string
  userId?: string
  action: PointsAction
  points: number
  description: string
  timestamp: number
}

// 用户积分数据
export interface UserPoints {
  totalPoints: number        // 总积分
  currentStreak: number     // 当前连续学习天数
  longestStreak: number      // 最长连续学习天数
  lastLoginDate: string      // 上次登录日期 (YYYY-MM-DD)
  todayPoints: number        // 今日获得积分
  totalLearningDays: number  // 总学习天数
  records: PointsRecord[]    // 积分记录
}

// 成就类型
export interface Achievement {
  id: string
  name: string              // 成就名称
  description: string       // 成就描述
  icon: string              // 成就图标
  requirement: number        // 解锁条件
  type: 'learning_count' | 'streak' | 'points' | 'correct_rate'
  unlocked: boolean          // 是否已解锁
  unlockedAt?: number       // 解锁时间
}

// 成就列表
export const ACHIEVEMENTS: Omit<Achievement, 'unlocked' | 'unlockedAt'>[] = [
  {
    id: 'first_step',
    name: '初学者',
    description: '完成第一次学习',
    icon: '🌟',
    requirement: 1,
    type: 'learning_count',
  },
  {
    id: 'curious_mind',
    name: '好奇宝宝',
    description: '学习5个知识点',
    icon: '🎯',
    requirement: 5,
    type: 'learning_count',
  },
  {
    id: 'knowledge_seeker',
    name: '知识探索者',
    description: '学习20个知识点',
    icon: '📚',
    requirement: 20,
    type: 'learning_count',
  },
  {
    id: 'master_learner',
    name: '学习达人',
    description: '学习50个知识点',
    icon: '🏆',
    requirement: 50,
    type: 'learning_count',
  },
  {
    id: 'three_day_streak',
    name: '三天打鱼',
    description: '连续学习3天',
    icon: '🔥',
    requirement: 3,
    type: 'streak',
  },
  {
    id: 'week_warrior',
    name: '一周战士',
    description: '连续学习7天',
    icon: '💪',
    requirement: 7,
    type: 'streak',
  },
  {
    id: 'month_master',
    name: '月度大师',
    description: '连续学习30天',
    icon: '👑',
    requirement: 30,
    type: 'streak',
  },
  {
    id: 'points_100',
    name: '百分达人',
    description: '累计获得100积分',
    icon: '💯',
    requirement: 100,
    type: 'points',
  },
  {
    id: 'points_500',
    name: '积分富豪',
    description: '累计获得500积分',
    icon: '💰',
    requirement: 500,
    type: 'points',
  },
  {
    id: 'points_1000',
    name: '知识富翁',
    description: '累计获得1000积分',
    icon: '🎖️',
    requirement: 1000,
    type: 'points',
  },
]
