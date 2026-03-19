/**
 * 学习路径生成器
 * 使用AI根据知识点生成完整的学习路径
 */

import type { LearningPath, LearningStep, LearningPathRequest } from '@/types/learningPath'
import { generateLearningContent } from './ai'

// 预置学习路径
const PRESET_PATHS: Record<string, Partial<LearningPath>> = {
  '一元二次方程': {
    title: '一元二次方程完整学习路径',
    description: '从基础概念到解法掌握，循序渐进学习一元二次方程',
    estimatedTotalTime: 45,
    difficulty: 'medium',
    steps: [
      {
        id: 'step_1',
        order: 1,
        type: 'prerequisite',
        title: '代数基础复习',
        knowledgePoint: '代数基础',
        description: '复习代数的基本概念，为学习方程打基础',
        interactiveType: 'quiz',
        estimatedTime: 5,
        difficulty: 'easy',
        completed: false,
      },
      {
        id: 'step_2',
        order: 2,
        type: 'prerequisite',
        title: '一元一次方程',
        knowledgePoint: '一元一次方程',
        description: '掌握一元一次方程的解法',
        interactiveType: 'quiz',
        estimatedTime: 8,
        difficulty: 'easy',
        completed: false,
      },
      {
        id: 'step_3',
        order: 3,
        type: 'core',
        title: '一元二次方程定义',
        knowledgePoint: '一元二次方程定义',
        description: '了解什么是一元二次方程，标准形式 ax²+bx+c=0',
        interactiveType: 'animation',
        estimatedTime: 5,
        difficulty: 'easy',
        completed: false,
      },
      {
        id: 'step_4',
        order: 4,
        type: 'core',
        title: '因式分解法',
        knowledgePoint: '因式分解法解方程',
        description: '学习使用因式分解法解一元二次方程',
        interactiveType: 'dragdrop',
        estimatedTime: 10,
        difficulty: 'medium',
        completed: false,
      },
      {
        id: 'step_5',
        order: 5,
        type: 'core',
        title: '求根公式',
        knowledgePoint: '一元二次方程求根公式',
        description: '学习使用求根公式 x=(-b±√(b²-4ac))/2a',
        interactiveType: 'slider',
        estimatedTime: 10,
        difficulty: 'medium',
        completed: false,
      },
      {
        id: 'step_6',
        order: 6,
        type: 'practice',
        title: '综合练习',
        knowledgePoint: '一元二次方程练习',
        description: '通过练习题巩固所学知识',
        interactiveType: 'quiz',
        estimatedTime: 7,
        difficulty: 'medium',
        completed: false,
      },
    ],
  },
  '勾股定理': {
    title: '勾股定理完整学习路径',
    description: '从直角三角形到勾股定理的应用',
    estimatedTotalTime: 35,
    difficulty: 'medium',
    steps: [
      {
        id: 'step_1',
        order: 1,
        type: 'prerequisite',
        title: '三角形基础',
        knowledgePoint: '三角形',
        description: '了解三角形的基本概念和分类',
        interactiveType: 'animation',
        estimatedTime: 5,
        difficulty: 'easy',
        completed: false,
      },
      {
        id: 'step_2',
        order: 2,
        type: 'prerequisite',
        title: '直角三角形',
        knowledgePoint: '直角三角形',
        description: '认识直角三角形的特点',
        interactiveType: 'slider',
        estimatedTime: 5,
        difficulty: 'easy',
        completed: false,
      },
      {
        id: 'step_3',
        order: 3,
        type: 'core',
        title: '勾股定理',
        knowledgePoint: '勾股定理',
        description: '学习 a²+b²=c² 的含义和证明',
        interactiveType: 'animation',
        estimatedTime: 8,
        difficulty: 'medium',
        completed: false,
      },
      {
        id: 'step_4',
        order: 4,
        type: 'core',
        title: '勾股定理应用',
        knowledgePoint: '勾股定理应用',
        description: '使用勾股定理解决实际问题',
        interactiveType: 'quiz',
        estimatedTime: 10,
        difficulty: 'medium',
        completed: false,
      },
      {
        id: 'step_5',
        order: 5,
        type: 'practice',
        title: '综合练习',
        knowledgePoint: '勾股定理练习',
        description: '通过练习题巩固所学知识',
        interactiveType: 'quiz',
        estimatedTime: 7,
        difficulty: 'medium',
        completed: false,
      },
    ],
  },
  '光合作用': {
    title: '光合作用完整学习路径',
    description: '从植物细胞到光合作用的全过程',
    estimatedTotalTime: 40,
    difficulty: 'medium',
    steps: [
      {
        id: 'step_1',
        order: 1,
        type: 'prerequisite',
        title: '植物细胞结构',
        knowledgePoint: '细胞结构',
        description: '了解植物细胞的基本结构',
        interactiveType: 'dragdrop',
        estimatedTime: 8,
        difficulty: 'easy',
        completed: false,
      },
      {
        id: 'step_2',
        order: 2,
        type: 'prerequisite',
        title: '叶绿体',
        knowledgePoint: '叶绿体',
        description: '认识叶绿体的结构和功能',
        interactiveType: 'animation',
        estimatedTime: 5,
        difficulty: 'easy',
        completed: false,
      },
      {
        id: 'step_3',
        order: 3,
        type: 'core',
        title: '光合作用过程',
        knowledgePoint: '光合作用',
        description: '学习光合作用的完整过程',
        interactiveType: 'animation',
        estimatedTime: 10,
        difficulty: 'medium',
        completed: false,
      },
      {
        id: 'step_4',
        order: 4,
        type: 'core',
        title: '光合作用方程式',
        knowledgePoint: '光合作用方程式',
        description: 'CO₂ + H₂O → 有机物 + O₂',
        interactiveType: 'dragdrop',
        estimatedTime: 7,
        difficulty: 'medium',
        completed: false,
      },
      {
        id: 'step_5',
        order: 5,
        type: 'extension',
        title: '光合作用的意义',
        knowledgePoint: '光合作用意义',
        description: '了解光合作用对地球生态的重要性',
        interactiveType: 'quiz',
        estimatedTime: 5,
        difficulty: 'easy',
        completed: false,
      },
      {
        id: 'step_6',
        order: 6,
        type: 'practice',
        title: '综合练习',
        knowledgePoint: '光合作用练习',
        description: '通过练习题巩固所学知识',
        interactiveType: 'quiz',
        estimatedTime: 5,
        difficulty: 'medium',
        completed: false,
      },
    ],
  },
}

// 关键词到预置路径的映射
const KEYWORD_TO_PATH: Record<string, string> = {
  '一元二次': '一元二次方程',
  '二次方程': '一元二次方程',
  '求根公式': '一元二次方程',
  '勾股': '勾股定理',
  '直角三角形': '勾股定理',
  '毕达哥拉斯': '勾股定理',
  '光合': '光合作用',
  '叶绿体': '光合作用',
}

/**
 * 生成学习路径
 */
export async function generateLearningPath(
  request: LearningPathRequest
): Promise<LearningPath> {
  const { knowledgePoint, userLevel = 'beginner', grade, subject } = request

  // 1. 检查预置路径
  const presetPath = findPresetPath(knowledgePoint)
  if (presetPath) {
    return {
      ...presetPath,
      id: generatePathId(),
      targetKnowledge: knowledgePoint,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      progress: 0,
    } as LearningPath
  }

  // 2. 使用AI生成学习路径
  try {
    const aiPath = await generatePathWithAI(request)
    if (aiPath) {
      return aiPath
    }
  } catch (error) {
    console.error('AI生成学习路径失败:', error)
  }

  // 3. 返回默认路径
  return generateDefaultPath(knowledgePoint, userLevel)
}

/**
 * 查找预置路径
 */
function findPresetPath(knowledgePoint: string): Partial<LearningPath> | null {
  // 精确匹配
  if (PRESET_PATHS[knowledgePoint]) {
    return PRESET_PATHS[knowledgePoint]
  }

  // 关键词匹配
  for (const [keyword, pathKey] of Object.entries(KEYWORD_TO_PATH)) {
    if (knowledgePoint.includes(keyword)) {
      return PRESET_PATHS[pathKey]
    }
  }

  return null
}

/**
 * 使用AI生成学习路径
 */
async function generatePathWithAI(
  request: LearningPathRequest
): Promise<LearningPath | null> {
  const prompt = buildPathPrompt(request)
  
  const result = await generateLearningContent({
    knowledgePoint: prompt,
    userContext: {
      grade: request.grade as any,
      subject: request.subject as any,
    },
  })

  if (!result.success || !result.data) {
    return null
  }

  // 解析AI响应为学习路径
  try {
    const pathData = JSON.parse(result.data.explanation)
    return {
      id: generatePathId(),
      title: pathData.title || `${request.knowledgePoint}学习路径`,
      targetKnowledge: request.knowledgePoint,
      description: pathData.description || '',
      estimatedTotalTime: pathData.estimatedTotalTime || 30,
      difficulty: pathData.difficulty || 'medium',
      steps: pathData.steps || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      progress: 0,
    }
  } catch {
    return null
  }
}

/**
 * 构建AI提示词
 */
function buildPathPrompt(request: LearningPathRequest): string {
  return `请为以下知识点设计一个完整的学习路径。

知识点：${request.knowledgePoint}
用户水平：${request.userLevel || '初学者'}
年级：${request.grade || '自动判断'}

请按照以下JSON格式返回学习路径：
{
  "title": "学习路径标题",
  "description": "路径描述",
  "estimatedTotalTime": 30,
  "difficulty": "easy|medium|hard",
  "steps": [
    {
      "id": "step_1",
      "order": 1,
      "type": "prerequisite|core|extension|practice",
      "title": "步骤标题",
      "knowledgePoint": "具体知识点",
      "description": "步骤描述",
      "interactiveType": "quiz|dragdrop|slider|animation|video",
      "estimatedTime": 5,
      "difficulty": "easy|medium|hard",
      "completed": false
    }
  ]
}

要求：
1. 前置知识要循序渐进
2. 核心知识要讲解透彻
3. 拓展知识要适度
4. 练习要分层设计
5. 总步骤控制在5-8步
6. 总时间控制在30-60分钟

只返回JSON，不要其他文字。`
}

/**
 * 生成默认学习路径
 */
function generateDefaultPath(
  knowledgePoint: string,
  userLevel: string
): LearningPath {
  const difficulty = userLevel === 'beginner' ? 'easy' : userLevel === 'advanced' ? 'hard' : 'medium'
  
  return {
    id: generatePathId(),
    title: `${knowledgePoint}学习路径`,
    targetKnowledge: knowledgePoint,
    description: `关于${knowledgePoint}的完整学习路径`,
    estimatedTotalTime: 30,
    difficulty,
    steps: [
      {
        id: 'step_1',
        order: 1,
        type: 'core',
        title: `${knowledgePoint}基础`,
        knowledgePoint,
        description: `学习${knowledgePoint}的基本概念`,
        interactiveType: 'animation',
        estimatedTime: 10,
        difficulty: 'easy',
        completed: false,
      },
      {
        id: 'step_2',
        order: 2,
        type: 'core',
        title: `${knowledgePoint}深入`,
        knowledgePoint: `${knowledgePoint}深入`,
        description: `深入了解${knowledgePoint}的原理`,
        interactiveType: 'quiz',
        estimatedTime: 10,
        difficulty,
        completed: false,
      },
      {
        id: 'step_3',
        order: 3,
        type: 'practice',
        title: '练习巩固',
        knowledgePoint: `${knowledgePoint}练习`,
        description: '通过练习题巩固所学知识',
        interactiveType: 'quiz',
        estimatedTime: 10,
        difficulty,
        completed: false,
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    progress: 0,
  }
}

/**
 * 生成路径ID
 */
function generatePathId(): string {
  return `path_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}