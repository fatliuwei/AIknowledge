/**
 * AI接口封装
 * 封装 Claude、OpenAI 和 MiniMax API 调用
 * 支持从数据库获取API密钥（三要素：model, baseUrl, apiKey）
 */

import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import type { GenerateRequest, GenerateResponse } from '@/types'
import { getActiveAPIKeys } from '@/lib/adminStore'

// 环境变量（作为后备）
const ENV_CLAUDE_API_KEY = process.env.NEXT_PUBLIC_CLAUDE_API_KEY || ''
const ENV_OPENAI_API_KEY = process.env.NEXT_PUBLIC_OPENAI_API_KEY || ''

// 客户端实例缓存
let anthropicClient: Anthropic | null = null
let openaiClient: OpenAI | null = null

interface AIKeyConfig {
  model: string
  baseUrl: string
  apiKey: string
}

/**
 * 获取API密钥（优先从三要素配置，后备到环境变量）
 */
async function getApiKey(): Promise<AIKeyConfig | null> {
  try {
    // 尝试从三要素配置获取
    const keys = getActiveAPIKeys()
    if (keys && keys.length > 0) {
      const activeKey = keys.find(k => k.isActive)
      if (activeKey) {
        return {
          model: activeKey.model,
          baseUrl: activeKey.baseUrl,
          apiKey: activeKey.apiKey,
        }
      }
    }
  } catch (error) {
    console.error('获取三要素配置失败:', error)
  }
  
  // 后备到环境变量
  if (ENV_CLAUDE_API_KEY) {
    return {
      model: 'claude-3-5-sonnet-20241022',
      baseUrl: 'https://api.anthropic.com',
      apiKey: ENV_CLAUDE_API_KEY,
    }
  }
  
  if (ENV_OPENAI_API_KEY) {
    return {
      model: 'gpt-4o',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: ENV_OPENAI_API_KEY,
    }
  }
  
  return null
}

/**
 * 使用 Anthropic Claude API
 */
async function generateWithClaude(request: GenerateRequest, config: AIKeyConfig): Promise<GenerateResponse> {
  try {
    const client = new Anthropic({
      apiKey: config.apiKey,
    })

    const prompt = buildPrompt(request)

    const response = await client.messages.create({
      model: config.model || 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    })

    const content = response.content[0]
    if (content.type === 'text') {
      return parseAIResponse(content.text)
    }

    return { success: false, error: 'No text response from Claude' }
  } catch (error) {
    console.error('Claude API error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Claude API error',
    }
  }
}

/**
 * 使用 OpenAI API
 */
async function generateWithOpenAI(request: GenerateRequest, config: AIKeyConfig): Promise<GenerateResponse> {
  try {
    const client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl,
    })

    const prompt = buildPrompt(request)

    const response = await client.chat.completions.create({
      model: config.model || 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
    })

    const content = response.choices[0]?.message?.content
    if (content) {
      return parseAIResponse(content)
    }

    return { success: false, error: 'No text response from OpenAI' }
  } catch (error) {
    console.error('OpenAI API error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'OpenAI API error',
    }
  }
}

/**
 * 使用 MiniMax API
 * MiniMax API 调用规范:
 * - API地址: https://api.minimax.chat/v1/text/chatcompletion_v2
 * - 需要在Header中设置: Authorization: Bearer $API_KEY
 * - 请求体: { model: $MODEL, messages: [...] }
 */
async function generateWithMiniMax(request: GenerateRequest, config: AIKeyConfig): Promise<GenerateResponse> {
  try {
    const prompt = buildPrompt(request)
    
    // 清理baseUrl，去除尾部斜杠和多余路径
    let baseUrl = config.baseUrl.replace(/\/+$/, '')
    // 如果baseUrl已经包含了完整路径，不再添加
    const hasCompletePath = baseUrl.includes('/v1/text/chatcompletion')
    const apiPath = hasCompletePath ? '' : '/v1/text/chatcompletion_v2'
    
    const response = await fetch(`${baseUrl}${apiPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          {
            role: 'user',
            content: prompt,
          }
        ],
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('MiniMax API error:', response.status, errorText)
      return {
        success: false,
        error: `MiniMax API error: ${response.status} - ${errorText}`,
      }
    }

    const data = await response.json()
    
    if (data.choices && data.choices[0] && data.choices[0].message) {
      const content = data.choices[0].message.content
      return parseAIResponse(content)
    }

    return { success: false, error: 'No text response from MiniMax' }
  } catch (error) {
    console.error('MiniMax API error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'MiniMax API error',
    }
  }
}

/**
 * 判断API类型并调用相应接口
 */
async function generateWithCustomAPI(request: GenerateRequest, config: AIKeyConfig): Promise<GenerateResponse> {
  const baseUrl = config.baseUrl.toLowerCase()
  
  // MiniMax
  if (baseUrl.includes('minimax')) {
    return generateWithMiniMax(request, config)
  }
  
  // Anthropic/Claude
  if (baseUrl.includes('anthropic')) {
    return generateWithClaude(request, config)
  }
  
  // OpenAI 兼容接口（默认）
  return generateWithOpenAI(request, config)
}

/**
 * 构建提示词
 */
function buildPrompt(request: GenerateRequest): string {
  const { knowledgePoint, userContext } = request

  return `你是一个K12教育内容的AI助手。请根据以下知识点生成可交互的学习内容。

知识点：${knowledgePoint}
年级：${userContext?.grade || '自动判断'}

请按照以下JSON格式返回：
{
  "explanation": "简短的知识点讲解，适合小学生理解",
  "interactiveType": "quiz|dragdrop|slider|animation|video",
  "component": "Quiz|DragDrop|SliderInteract|AnimationDemo|VideoPlayer",
  "props": {
    // 根据组件类型生成对应的props
  },
  "questions": [
    {
      "id": "1",
      "question": "题目内容",
      "options": [
        { "id": "A", "text": "选项A", "isCorrect": false },
        { "id": "B", "text": "选项B", "isCorrect": true }
      ],
      "explanation": "答案解析"
    }
  ]
}

组件说明：
- Quiz: 选择题，需要question, options
- DragDrop: 拖拽配对，需要items, targets
- SliderInteract: 滑块交互，需要min, max, step, label, formula
- AnimationDemo: 动画演示，需要animationType
- VideoPlayer: 视频播放器，需要url（视频链接，支持YouTube和Bilibili），可选title, markers, interactiveQuestions

只返回JSON，不要其他文字。`
}

/**
 * 解析 AI 响应
 */
function parseAIResponse(text: string): GenerateResponse {
  try {
    // 提取 JSON 部分（处理可能的前后缀/后缀）
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      return { success: false, error: 'No JSON found in response' }
    }

    const data = JSON.parse(jsonMatch[0])
    return { success: true, data }
  } catch (error) {
    console.error('Failed to parse AI response:', error)
    return {
      success: false,
      error: 'Failed to parse AI response',
    }
  }
}

// 本地预设内容（作为API调用失败的降级方案）
const PRESET_CONTENTS: Record<string, GenerateResponse> = {
  '圆的面积公式': {
    success: true,
    data: {
      explanation: '圆的面积公式是 S = πr²，其中 S 表示面积，r 表示半径，π 约等于 3.14。这个公式告诉我们，圆的面积等于半径的平方乘以圆周率。',
      interactiveType: 'slider',
      component: 'SliderInteract',
      props: {
        min: 1,
        max: 10,
        step: 0.1,
        label: '半径',
        formula: 'S = π * r²',
        unit: 'cm'
      },
      questions: [
        {
          id: '1',
          question: '一个半径为 5cm 的圆，面积是多少？',
          options: [
            { id: 'A', text: '15.7 cm²', isCorrect: false },
            { id: 'B', text: '31.4 cm²', isCorrect: false },
            { id: 'C', text: '78.5 cm²', isCorrect: true },
            { id: 'D', text: '157 cm²', isCorrect: false }
          ],
          explanation: '根据圆的面积公式 S = πr²，代入 r=5，得到 S = 3.14 × 5² = 3.14 × 25 = 78.5 cm²。'
        }
      ]
    }
  },
  '光合作用': {
    success: true,
    data: {
      explanation: '光合作用是绿色植物利用光能，将二氧化碳和水转化为有机物（如葡萄糖）并释放氧气的过程。这个过程主要发生在植物的叶绿体中。',
      interactiveType: 'animation',
      component: 'AnimationDemo',
      props: {
        animationType: 'default',
        explanation: '光合作用的过程包括光反应和暗反应两个阶段。光反应在叶绿体的类囊体膜上进行，暗反应在叶绿体的基质中进行。'
      },
      questions: [
        {
          id: '1',
          question: '光合作用的主要场所是？',
          options: [
            { id: 'A', text: '线粒体', isCorrect: false },
            { id: 'B', text: '叶绿体', isCorrect: true },
            { id: 'C', text: '细胞核', isCorrect: false },
            { id: 'D', text: '细胞质', isCorrect: false }
          ],
          explanation: '光合作用主要发生在植物细胞的叶绿体中，叶绿体含有叶绿素，能够吸收光能。'
        }
      ]
    }
  },
  '浮力原理': {
    success: true,
    data: {
      explanation: '浮力原理（阿基米德原理）指出，浸在液体中的物体受到向上的浮力，浮力的大小等于物体排开的液体所受的重力。',
      interactiveType: 'dragdrop',
      component: 'DragDrop',
      props: {
        items: [
          { id: 'item1', text: '浮力' },
          { id: 'item2', text: '重力' },
          { id: 'item3', text: '排开液体重量' }
        ],
        targets: [
          { id: 'target1', text: '等于', acceptedIds: ['item1', 'item3'] },
          { id: 'target2', text: '方向向上', acceptedIds: ['item1'] },
          { id: 'target3', text: '方向向下', acceptedIds: ['item2'] }
        ]
      },
      questions: [
        {
          id: '1',
          question: '当物体的密度大于液体密度时，物体将？',
          options: [
            { id: 'A', text: '上浮', isCorrect: false },
            { id: 'B', text: '下沉', isCorrect: true },
            { id: 'C', text: '悬浮', isCorrect: false },
            { id: 'D', text: '漂浮', isCorrect: false }
          ],
          explanation: '当物体密度大于液体密度时，物体所受的重力大于浮力，因此物体会下沉。'
        }
      ]
    }
  }
}

/**
 * 生成学习内容（主入口）
 */
export async function generateLearningContent(
  request: GenerateRequest
): Promise<GenerateResponse> {
  // 首先检查本地预设内容
  const presetKey = request.knowledgePoint.trim()
  if (PRESET_CONTENTS[presetKey]) {
    return {
      ...PRESET_CONTENTS[presetKey],
      fromCache: true
    }
  }

  // 获取API密钥配置（三要素）
  const config = await getApiKey()
  
  if (!config) {
    // 如果没有API配置，尝试返回一个通用的预设内容
    return {
      success: true,
      data: {
        explanation: `关于"${request.knowledgePoint}"的学习内容正在生成中。这是一个预设的学习内容，实际内容将根据你的年级和学习需求进行定制。`,
        interactiveType: 'quiz',
        component: 'Quiz',
        props: {
          question: `关于"${request.knowledgePoint}"的问题`,
          options: [
            { id: 'A', text: '选项A', isCorrect: false },
            { id: 'B', text: '选项B', isCorrect: true },
            { id: 'C', text: '选项C', isCorrect: false },
            { id: 'D', text: '选项D', isCorrect: false }
          ],
          explanation: '这是一个预设的答案解析。'
        },
        questions: [
          {
            id: '1',
            question: `关于"${request.knowledgePoint}"的问题`,
            options: [
              { id: 'A', text: '选项A', isCorrect: false },
              { id: 'B', text: '选项B', isCorrect: true },
              { id: 'C', text: '选项C', isCorrect: false },
              { id: 'D', text: '选项D', isCorrect: false }
            ],
            explanation: '这是一个预设的答案解析。'
          }
        ]
      },
      fromCache: true,
      cacheInfo: {
        createdAt: new Date().toISOString(),
        hitCount: 1
      }
    }
  }

  try {
    // 根据API类型调用相应接口
    const result = await generateWithCustomAPI(request, config)
    return result
  } catch (error) {
    console.error('API调用失败，使用本地预设内容:', error)
    // API调用失败时，返回通用预设内容
    return {
      success: true,
      data: {
        explanation: `关于"${request.knowledgePoint}"的学习内容。由于API调用暂时不可用，这是一个基于本地预设的学习内容。`,
        interactiveType: 'quiz',
        component: 'Quiz',
        props: {
          question: `关于"${request.knowledgePoint}"的问题`,
          options: [
            { id: 'A', text: '选项A', isCorrect: false },
            { id: 'B', text: '选项B', isCorrect: true },
            { id: 'C', text: '选项C', isCorrect: false },
            { id: 'D', text: '选项D', isCorrect: false }
          ],
          explanation: '这是一个预设的答案解析。'
        },
        questions: [
          {
            id: '1',
            question: `关于"${request.knowledgePoint}"的问题`,
            options: [
              { id: 'A', text: '选项A', isCorrect: false },
              { id: 'B', text: '选项B', isCorrect: true },
              { id: 'C', text: '选项C', isCorrect: false },
              { id: 'D', text: '选项D', isCorrect: false }
            ],
            explanation: '这是一个预设的答案解析。'
          }
        ]
      },
      fromCache: true,
      cacheInfo: {
        createdAt: new Date().toISOString(),
        hitCount: 1
      }
    }
  }
}
