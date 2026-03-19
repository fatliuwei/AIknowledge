/**
 * 学习路径类型定义
 */

// 学习步骤类型
export type LearningStepType = 'prerequisite' | 'core' | 'extension' | 'practice'

// 学习步骤
export interface LearningStep {
  id: string
  order: number
  type: LearningStepType
  title: string
  knowledgePoint: string
  description: string
  interactiveType: 'quiz' | 'dragdrop' | 'slider' | 'animation' | 'video'
  estimatedTime: number // 预估时间（分钟）
  difficulty: 'easy' | 'medium' | 'hard'
  completed: boolean
  score?: number
  content?: {
    explanation: string
    component: string
    props: Record<string, unknown>
    questions?: Array<{
      id: string
      question: string
      options: Array<{
        id: string
        text: string
        isCorrect: boolean
      }>
      explanation?: string
    }>
  }
}

// 学习路径
export interface LearningPath {
  id: string
  title: string
  targetKnowledge: string
  description: string
  estimatedTotalTime: number // 总预估时间（分钟）
  difficulty: 'easy' | 'medium' | 'hard'
  steps: LearningStep[]
  createdAt: string
  updatedAt: string
  progress: number // 完成进度 0-100
}

// 学习路径生成请求
export interface LearningPathRequest {
  knowledgePoint: string
  userLevel?: 'beginner' | 'intermediate' | 'advanced'
  grade?: string
  subject?: string
}

// 学习路径生成响应
export interface LearningPathResponse {
  success: boolean
  data?: LearningPath
  error?: string
}

// 用户学习进度
export interface UserLearningProgress {
  pathId: string
  userId: string
  currentStepIndex: number
  completedSteps: string[]
  stepScores: Record<string, number>
  totalTimeSpent: number // 总学习时间（秒）
  startedAt: string
  lastAccessedAt: string
  completedAt?: string
}