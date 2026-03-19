// 知识点类型定义

export type Grade = 
  | '小学一年级' | '小学二年级' | '小学三年级' 
  | '小学四年级' | '小学五年级' | '小学六年级'
  | '初中一年级' | '初中二年级' | '初中三年级'
  | '高中一年级' | '高中二年级' | '高中三年级'
  | '大学'

export type Subject = '数学' | '科学' | '语文' | '英语' | '物理' | '化学' | '生物' | '历史' | '地理'

export type ContentStatus = 'draft' | 'pending' | 'published' | 'rejected'

// 骨架定义
export interface SkeletonContent {
  definition: string      // 是什么（一句话定义）
  purpose: string       // 有什么用
  relatedTopics: string[] // 和谁有关
}

// 复述讲解
export interface ExplanationContent {
  content: string       // 趣味讲解
  analogy: string      // 生活化类比
}

// 典型例子
export interface ExampleContent {
  content: string      // 例子内容
  type: 'formula' | 'concept' | 'method'
}

// 题目
export interface QuizQuestion {
  question: string
  options: { id: string; text: string; isCorrect: boolean }[]
  explanation: string
}

// 完整知识点
export interface KnowledgePoint {
  id: string
  name: string           // 知识点名称
  grade: Grade          // 年级
  subject: Subject      // 学科
  tags: string[]        // 标签
  difficulty: number   // 难度 1-5
  
  // 五步学习素材
  skeleton: SkeletonContent
  explanation: ExplanationContent
  example: ExampleContent
  quiz: {
    questions: QuizQuestion[]  // 3道题
  }
  
  // 元数据
  status: ContentStatus    // 状态
  createdAt: string
  updatedAt: string
  author?: string
}

// 待审核的知识点（AI生成后）
export interface PendingKnowledgePoint {
  id: string
  prompt: string         // 原始提示词
  knowledgePoint: KnowledgePoint
  generatedBy: string    // 使用的AI模型
  generatedAt: string
  status: 'pending' | 'approved' | 'rejected'
  reviewedAt?: string
  reviewer?: string
}

// AI模型配置
export interface AIModelConfig {
  id: string
  name: string           // 显示名称
  provider: 'deepseek' | 'minimax' | 'glm5' | 'openai' | 'claude'
  apiKey: string
  endpoint?: string      // 自定义端点
  model: string         // 模型名称
  maxTokens: number
  temperature: number
  isActive: boolean
  priority: number      // 优先级
}

// 年级和学科选项
export const GRADES: Grade[] = [
  '小学一年级', '小学二年级', '小学三年级',
  '小学四年级', '小学五年级', '小学六年级',
  '初中一年级', '初中二年级', '初中三年级',
  '高中一年级', '高中二年级', '高中三年级',
  '大学'
]

export const SUBJECTS: Subject[] = [
  '数学', '科学', '语文', '英语', '物理', '化学', '生物', '历史', '地理'
]

// 小学数学知识点（示例）
export const PRIMARY_MATH_POINTS: Omit<KnowledgePoint, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: '10以内加减法',
    grade: '小学一年级',
    subject: '数学',
    tags: ['计算', '基础'],
    difficulty: 1,
    skeleton: {
      definition: '10以内加减法是指两个数相加或相减，结果不大于10的运算。',
      purpose: '培养最基本的数感，为后续学习打基础',
      relatedTopics: ['数的认识', '20以内加减法']
    },
    explanation: {
      content: '10以内的加减法是最基础的计算。比如：1+2=3，5-2=3。',
      analogy: '就像把苹果加起来或吃掉一样，加就是变多，减就是变少。'
    },
    example: {
      content: '小明有3个苹果，妈妈又给了2个，现在小明有几个苹果？\n3 + 2 = 5（个）',
      type: 'formula'
    },
    quiz: {
      questions: [
        {
          question: '2 + 3 = ?',
          options: [
            { id: 'a', text: '4', isCorrect: false },
            { id: 'b', text: '5', isCorrect: true },
            { id: 'c', text: '6', isCorrect: false },
            { id: 'd', text: '3', isCorrect: false }
          ],
          explanation: '2 + 3 = 5'
        },
        {
          question: '8 - 3 = ?',
          options: [
            { id: 'a', text: '4', isCorrect: false },
            { id: 'b', text: '5', isCorrect: true },
            { id: 'c', text: '6', isCorrect: false },
            { id: 'd', text: '7', isCorrect: false }
          ],
          explanation: '8 - 3 = 5'
        },
        {
          question: '7 + 1 = ?',
          options: [
            { id: 'a', text: '6', isCorrect: false },
            { id: 'b', text: '7', isCorrect: false },
            { id: 'c', text: '8', isCorrect: true },
            { id: 'd', text: '9', isCorrect: false }
          ],
          explanation: '7 + 1 = 8'
        }
      ]
    },
    status: 'published'
  },
  {
    name: '认识正方形',
    grade: '小学一年级',
    subject: '数学',
    tags: ['图形', '几何'],
    difficulty: 1,
    skeleton: {
      definition: '正方形是四条边都相等、四个角都是直角的四边形。',
      purpose: '认识基本几何图形，培养空间观念',
      relatedTopics: ['长方形', '三角形', '圆形']
    },
    explanation: {
      content: '正方形就像一块正方形的瓷砖，它的四条边一样长，四个角都是方方正正的90度。',
      analogy: '想象一下魔方的一个面，那就是正方形。'
    },
    example: {
      content: '找一找身边的正方形：桌面、窗户、书本封面...它们都有四条相等的边。',
      type: 'concept'
    },
    quiz: {
      questions: [
        {
          question: '正方形有几条边？',
          options: [
            { id: 'a', text: '3条', isCorrect: false },
            { id: 'b', text: '4条', isCorrect: true },
            { id: 'c', text: '5条', isCorrect: false },
            { id: 'd', text: '6条', isCorrect: false }
          ],
          explanation: '正方形是四边形，有4条边'
        },
        {
          question: '正方形的四个角是什么角？',
          options: [
            { id: 'a', text: '锐角', isCorrect: false },
            { id: 'b', text: '钝角', isCorrect: false },
            { id: 'c', text: '直角', isCorrect: true },
            { id: 'd', text: '平角', isCorrect: false }
          ],
          explanation: '正方形的四个角都是90度的直角'
        },
        {
          question: '正方形的四条边长度相等吗？',
          options: [
            { id: 'a', text: '相等', isCorrect: true },
            { id: 'b', text: '不相等', isCorrect: false },
            { id: 'c', text: '对边相等', isCorrect: false },
            { id: 'd', text: '不确定', isCorrect: false }
          ],
          explanation: '正方形的四条边长度完全相等'
        }
      ]
    },
    status: 'published'
  },
  {
    name: '100以内加减法',
    grade: '小学二年级',
    subject: '数学',
    tags: ['计算', '进阶'],
    difficulty: 2,
    skeleton: {
      definition: '100以内加减法是指两个数相加或相减，结果不超过100的运算。',
      purpose: '掌握两位数的计算方法，培养计算能力',
      relatedTopics: ['10以内加减法', '1000以内加减法']
    },
    explanation: {
      content: '100以内的加减法和10以内类似，但是要注意进位和退位。比如：35+27=62，83-45=38。',
      analogy: '就像搭积木，个位满了10个就要往十位进1，不够就要从十位借1。'
    },
    example: {
      content: '例题：商店里有45个苹果，卖出27个，还剩多少个？\n45 - 27 = 18（个）\n答：还剩18个苹果。',
      type: 'formula'
    },
    quiz: {
      questions: [
        {
          question: '36 + 24 = ?',
          options: [
            { id: 'a', text: '50', isCorrect: false },
            { id: 'b', text: '60', isCorrect: true },
            { id: 'c', text: '70', isCorrect: false },
            { id: 'd', text: '80', isCorrect: false }
          ],
          explanation: '36 + 24 = 60'
        },
        {
          question: '75 - 38 = ?',
          options: [
            { id: 'a', text: '35', isCorrect: false },
            { id: 'b', text: '37', isCorrect: true },
            { id: 'c', text: '47', isCorrect: false },
            { id: 'd', text: '33', isCorrect: false }
          ],
          explanation: '75 - 38 = 37'
        },
        {
          question: '89 + 11 = ?',
          options: [
            { id: 'a', text: '90', isCorrect: false },
            { id: 'b', text: '98', isCorrect: false },
            { id: 'c', text: '100', isCorrect: true },
            { id: 'd', text: '110', isCorrect: false }
          ],
          explanation: '89 + 11 = 100'
        }
      ]
    },
    status: 'published'
  }
]

// 小学科学知识点（示例）
export const PRIMARY_SCIENCE_POINTS: Omit<KnowledgePoint, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: '水的三态变化',
    grade: '小学三年级',
    subject: '科学',
    tags: ['物理', '物质'],
    difficulty: 2,
    skeleton: {
      definition: '水有固态、液态、气态三种状态，温度变化会导致状态转变。',
      purpose: '认识物质的三种基本状态，理解状态变化原理',
      relatedTopics: ['温度', '蒸发', '凝结']
    },
    explanation: {
      content: '水在不同温度下会变成不同的形态：0℃以下变成冰（固态），0-100℃是水（液态），100℃以上变成水蒸气（气态）。',
      analogy: '就像变魔术一样，水可以变成冰块、可以流动、还可以变成看不见的蒸汽！'
    },
    example: {
      content: '生活中的例子：\n1. 冬天河水结冰（液态→固态）\n2. 烧开水时冒出的白气（液态→气态）\n3. 夏天冰棍化了（固态→液态）',
      type: 'concept'
    },
    quiz: {
      questions: [
        {
          question: '水在多少度时结冰？',
          options: [
            { id: 'a', text: '0℃', isCorrect: true },
            { id: 'b', text: '100℃', isCorrect: false },
            { id: 'c', text: '50℃', isCorrect: false },
            { id: 'd', text: '-10℃', isCorrect: false }
          ],
          explanation: '水在0℃时开始结冰，变成固态'
        },
        {
          question: '水在多少度时沸腾变成水蒸气？',
          options: [
            { id: 'a', text: '0℃', isCorrect: false },
            { id: 'b', text: '50℃', isCorrect: false },
            { id: 'c', text: '100℃', isCorrect: true },
            { id: 'd', text: '200℃', isCorrect: false }
          ],
          explanation: '水在100℃时沸腾，变成气态的水蒸气'
        },
        {
          question: '冰变成水是什么变化？',
          options: [
            { id: 'a', text: '气化', isCorrect: false },
            { id: 'b', text: '凝固', isCorrect: false },
            { id: 'c', text: '熔化', isCorrect: true },
            { id: 'd', text: '蒸发', isCorrect: false }
          ],
          explanation: '冰（固态）变成水（液态）叫做熔化'
        }
      ]
    },
    status: 'published'
  },
  {
    name: '植物的生长',
    grade: '小学三年级',
    subject: '科学',
    tags: ['生物', '植物'],
    difficulty: 1,
    skeleton: {
      definition: '植物生长需要阳光、水分、空气和适宜的温度。',
      purpose: '了解植物生长的基本条件，培养观察能力',
      relatedTopics: ['植物的结构', '光合作用']
    },
    explanation: {
      content: '植物就像我们一样，需要吃饭才能长大。阳光是植物的"食物来源"，水是"饮料"，空气是"呼吸"。',
      analogy: '植物生长就像照顾小宠物，需要细心呵护，给它阳光、水和空气。'
    },
    example: {
      content: '种植绿豆芽的步骤：\n1. 准备绿豆种子\n2. 放入水中浸泡\n3. 放在温暖的地方\n4. 每天浇水\n5. 几天后就会发芽',
      type: 'method'
    },
    quiz: {
      questions: [
        {
          question: '植物生长需要什么？',
          options: [
            { id: 'a', text: '只需要水', isCorrect: false },
            { id: 'b', text: '只需要阳光', isCorrect: false },
            { id: 'c', text: '阳光、水分、空气', isCorrect: true },
            { id: 'd', text: '不需要空气', isCorrect: false }
          ],
          explanation: '植物生长需要阳光、水分、空气和适宜的温度'
        },
        {
          question: '植物的哪部分负责制造"食物"？',
          options: [
            { id: 'a', text: '根', isCorrect: false },
            { id: 'b', text: '茎', isCorrect: false },
            { id: 'c', text: '叶', isCorrect: true },
            { id: 'd', text: '花', isCorrect: false }
          ],
          explanation: '叶子通过光合作用制造营养物质'
        },
        {
          question: '种子发芽需要什么条件？',
          options: [
            { id: 'a', text: '寒冷', isCorrect: false },
            { id: 'b', text: '干燥', isCorrect: false },
            { id: 'c', text: '水分和温度', isCorrect: true },
            { id: 'd', text: '黑暗', isCorrect: false }
          ],
          explanation: '种子发芽需要适量的水分和适宜的温度'
        }
      ]
    },
    status: 'published'
  }
]
