// 知识点类型
export type Subject = 'math' | 'science' | 'physics' | 'chemistry' | 'biology'
export type Grade = '小学3年级' | '小学4年级' | '小学5年级' | '小学6年级' | '初中1年级' | '初中2年级'

// 交互类型
export type InteractiveType = 'quiz' | 'dragdrop' | 'slider' | 'animation'

// 组件类型
export type ComponentType = 'Quiz' | 'DragDrop' | 'SliderInteract' | 'AnimationDemo' | 'GeometryCanvas' | 'VideoPlayer' | 'ImageExplainer'

// 知识点分析结果
export interface KnowledgeAnalysis {
  subject: Subject
  type: InteractiveType
  component: ComponentType
  difficulty: 'easy' | 'medium' | 'hard'
  grade?: Grade
}

// 题目选项
export interface QuestionOption {
  id: string
  text: string
  isCorrect: boolean
}

// 题目
export interface Question {
  id: string
  question: string
  options: QuestionOption[]
  explanation?: string
}

// 拖拽项
export interface DraggableItem {
  id: string
  text: string
  imageUrl?: string
}

// 拖放目标
export interface DropTarget {
  id: string
  text: string
  acceptedIds: string[]
}

// 滑块配置
export interface SliderConfig {
  min: number
  max: number
  step: number
  defaultValue: number
  label: string
  formula?: string
  unit?: string
}

// 动画配置
export interface AnimationConfig {
  type: 'fade' | 'slide' | 'bounce' | 'rotate'
  duration: number
  delay?: number
}

// 用户上下文
export interface UserContext {
  grade?: Grade
  subject?: Subject
}

// AI生成请求
export interface GenerateRequest {
  knowledgePoint: string
  userContext?: UserContext
  forceRegenerate?: boolean // 是否强制重新生成
}

// AI生成响应
export interface GenerateResponse {
  success: boolean
  data?: {
    explanation: string
    interactiveType: InteractiveType
    component: ComponentType
    props: Record<string, unknown>
    questions?: Question[]
  }
  error?: string
  fromCache?: boolean // 是否来自缓存
  cacheInfo?: {
    createdAt: string
    hitCount: number
  }
}

// 交互组件props
export interface QuizProps {
  question: string
  options: QuestionOption[]
  onAnswer: (isCorrect: boolean) => void
  explanation?: string
}

export interface DragDropProps {
  items: DraggableItem[]
  targets: DropTarget[]
  onMatch: (itemId: string, targetId: string) => void
  onComplete: () => void
}

export interface SliderInteractProps {
  config: SliderConfig
  onValueChange: (value: number) => void
}

export interface AnimationDemoProps {
  explanation: string
  animationType: string
  onComplete: () => void
}
