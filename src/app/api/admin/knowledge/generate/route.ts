/**
 * AI生成知识点 API
 * POST /api/admin/knowledge/generate
 * 
 * 使用用户配置的三要素API密钥（model, baseUrl, apiKey）
 */

import { NextRequest, NextResponse } from 'next/server'
import { addPendingKnowledgePoint } from '@/lib/knowledgeStore'
import { getActiveAPIKeys } from '@/lib/adminStore'
import { KnowledgePoint } from '@/types/knowledgePoint'

// AI生成提示词模板
const GENERATION_PROMPT = `请为以下知识点生成五步学习内容。

知识点：{knowledgePoint}
年级：{grade}
学科：{subject}

请按以下JSON格式返回（只需返回JSON，不要其他内容）：
{{
  "name": "知识点名称",
  "grade": "{grade}",
  "subject": "{subject}",
  "tags": ["标签1", "标签2"],
  "difficulty": 1-5的数字,
  "skeleton": {{
    "definition": "一句话定义（30字以内）",
    "purpose": "学习这个知识点的意义（30字以内）",
    "relatedTopics": ["相关知识点1", "相关知识点2"]
  }},
  "explanation": {{
    "content": "趣味讲解内容（100-200字）",
    "analogy": "生活化类比（50-100字）"
  }},
  "example": {{
    "content": "典型例子/例题（100-200字）",
    "type": "formula" | "concept" | "method"
  }},
  "quiz": {{
    "questions": [
      {{
        "question": "题目内容",
        "options": [
          {{"id": "a", "text": "选项A", "isCorrect": false}},
          {{"id": "b", "text": "选项B", "isCorrect": true}},
          {{"id": "c", "text": "选项C", "isCorrect": false}},
          {{"id": "d", "text": "选项D", "isCorrect": false}}
        ],
        "explanation": "解析内容"
      }}
    ]
  }}
}}`

interface AIKeyConfig {
  model: string
  baseUrl: string
  apiKey: string
  name?: string
}

/**
 * 使用用户配置的三要素API调用AI
 */
async function callAIApiWithConfig(prompt: string, config: AIKeyConfig): Promise<string | null> {
  const { model, baseUrl, apiKey } = config
  
  // 清理baseUrl，去除尾部斜杠
  let cleanBaseUrl = baseUrl.replace(/\/+$/, '')
  
  // 根据baseUrl判断API类型
  const isMiniMax = cleanBaseUrl.includes('minimax')
  const isAnthropic = cleanBaseUrl.includes('anthropic')
  const isOpenAI = cleanBaseUrl.includes('openai')
  const isDeepSeek = cleanBaseUrl.includes('deepseek')
  
  console.log('调用AI API:', { baseUrl: cleanBaseUrl, model, isMiniMax, isAnthropic, isOpenAI, isDeepSeek })
  
  try {
    // MiniMax API
    if (isMiniMax) {
      console.log('Using MiniMax API')
      const apiPath = cleanBaseUrl.includes('/v1/') ? '' : '/v1/text/chatcompletion_v2'
      const response = await fetch(`${cleanBaseUrl}${apiPath}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
        }),
      })
      
      if (response.ok) {
        const data = await response.json()
        if (data.choices && data.choices[0] && data.choices[0].message) {
          return data.choices[0].message.content
        }
      }
      console.error('MiniMax API error:', await response.text())
      return null
    }
    
    // Anthropic/Claude API
    if (isAnthropic || model.includes('claude')) {
      console.log('Using Claude API')
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: model || 'claude-3-5-sonnet-20241022',
          max_tokens: 4000,
          messages: [{ role: 'user', content: prompt }]
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        return data.content[0].text
      }
      console.error('Claude API error:', await response.text())
      return null
    }
    
    // DeepSeek API
    if (isDeepSeek) {
      console.log('Using DeepSeek API')
      const response = await fetch(`${cleanBaseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat', // DeepSeek的标准模型名称
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 4000,
          temperature: 0.7
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        console.log('DeepSeek API response:', data)
        return data.choices[0].message.content
      }
      console.error('DeepSeek API error:', await response.text())
      return null
    }
    
    // OpenAI API
    console.log('Using OpenAI API')
    const response = await fetch(`${cleanBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || 'gpt-4o',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 4000
      })
    })
    
    if (response.ok) {
      const data = await response.json()
      return data.choices[0].message.content
    }
    console.error('OpenAI API error:', await response.text())
    return null
    
  } catch (error) {
    console.error('AI API call error:', error)
    return null
  }
}

// 本地预设内容（作为API调用失败的降级方案）
const PRESET_KNOWLEDGE_POINTS: Record<string, Partial<KnowledgePoint>> = {
  '圆的面积公式': {
    name: '圆的面积公式',
    tags: ['数学', '几何', '公式'],
    difficulty: 3,
    skeleton: {
      definition: '圆的面积等于π乘以半径的平方',
      purpose: '计算圆形物体的面积，解决实际问题',
      relatedTopics: ['圆的周长', '半径', '直径']
    },
    explanation: {
      content: '圆的面积公式是S=πr²，其中S表示面积，r表示半径，π约等于3.14。这个公式告诉我们，圆的面积与半径的平方成正比。',
      analogy: '想象在圆里铺正方形，半径越长，能铺的正方形越多，面积就越大。'
    },
    example: {
      content: '例题：一个圆的半径是5厘米，它的面积是多少？\n解答：S=πr²=3.14×5²=3.14×25=78.5平方厘米',
      type: 'formula'
    },
    quiz: {
      questions: [
        {
          question: '一个半径为3厘米的圆，面积是多少？',
          options: [
            { id: 'a', text: '9π平方厘米', isCorrect: true },
            { id: 'b', text: '6π平方厘米', isCorrect: false },
            { id: 'c', text: '3π平方厘米', isCorrect: false },
            { id: 'd', text: '12π平方厘米', isCorrect: false }
          ],
          explanation: '根据公式S=πr²，代入r=3，得到S=π×3²=9π平方厘米。'
        }
      ]
    }
  },
  '光合作用': {
    name: '光合作用',
    tags: ['生物', '植物', '能量'],
    difficulty: 4,
    skeleton: {
      definition: '绿色植物利用光能将二氧化碳和水转化为有机物并释放氧气',
      purpose: '为植物提供能量，维持生态系统的碳氧平衡',
      relatedTopics: ['叶绿体', '呼吸作用', '生态系统']
    },
    explanation: {
      content: '光合作用是绿色植物的重要生理过程，发生在叶绿体中。植物吸收光能，将二氧化碳和水转化为葡萄糖等有机物，并释放氧气。',
      analogy: '光合作用就像植物的"厨房"，用阳光作为能源，把二氧化碳和水"烹饪"成有机物。'
    },
    example: {
      content: '实例：植物在阳光下进行光合作用，吸收二氧化碳，释放氧气，为人类和动物提供氧气和食物来源。',
      type: 'concept'
    },
    quiz: {
      questions: [
        {
          question: '光合作用的主要场所是？',
          options: [
            { id: 'a', text: '线粒体', isCorrect: false },
            { id: 'b', text: '叶绿体', isCorrect: true },
            { id: 'c', text: '细胞核', isCorrect: false },
            { id: 'd', text: '细胞质', isCorrect: false }
          ],
          explanation: '光合作用主要发生在植物细胞的叶绿体中，叶绿体含有叶绿素，能够吸收光能。'
        }
      ]
    }
  },
  '浮力原理': {
    name: '浮力原理',
    tags: ['物理', '力学', '流体'],
    difficulty: 4,
    skeleton: {
      definition: '浸在液体中的物体受到向上的浮力，大小等于排开液体的重力',
      purpose: '解释物体在液体中的浮沉现象，设计船舶等浮力设备',
      relatedTopics: ['重力', '密度', '阿基米德原理']
    },
    explanation: {
      content: '浮力原理（阿基米德原理）指出，浸在液体中的物体受到向上的浮力，浮力的大小等于物体排开的液体所受的重力。当浮力大于重力时，物体上浮；等于重力时，物体悬浮；小于重力时，物体下沉。',
      analogy: '浮力就像一只无形的手，托着物体向上，托力的大小取决于物体"挤走"了多少液体。'
    },
    example: {
      content: '例题：一个体积为1立方米的物体，全部浸没在水中，受到的浮力是多少？（水的密度为1000kg/m³，g=10N/kg）\n解答：浮力F=ρgV=1000×10×1=10000牛顿',
      type: 'formula'
    },
    quiz: {
      questions: [
        {
          question: '当物体的密度大于液体密度时，物体将？',
          options: [
            { id: 'a', text: '上浮', isCorrect: false },
            { id: 'b', text: '下沉', isCorrect: true },
            { id: 'c', text: '悬浮', isCorrect: false },
            { id: 'd', text: '漂浮', isCorrect: false }
          ],
          explanation: '当物体密度大于液体密度时，物体所受的重力大于浮力，因此物体会下沉。'
        }
      ]
    }
  }
}

// 生成通用预设内容
function generateGenericPreset(knowledgePoint: string, grade: string, subject: string): Partial<KnowledgePoint> {
  return {
    name: knowledgePoint,
    tags: [subject, '基础知识'],
    difficulty: 2,
    skeleton: {
      definition: `${knowledgePoint}是${subject}中的一个重要概念`,
      purpose: `学习${knowledgePoint}有助于理解相关知识`,
      relatedTopics: [`${subject}基础`, '相关概念']
    },
    explanation: {
      content: `这是关于${knowledgePoint}的详细讲解。由于AI API暂时不可用，这是一个基于预设模板的学习内容。在实际应用中，这里会有更详细的讲解。`,
      analogy: `可以把${knowledgePoint}比作日常生活中的例子，帮助理解其原理。`
    },
    example: {
      content: `关于${knowledgePoint}的典型例子：这里会有具体的例子或例题，帮助巩固理解。`,
      type: 'concept'
    },
    quiz: {
      questions: [
        {
          question: `关于${knowledgePoint}的问题`,
          options: [
            { id: 'a', text: '选项A', isCorrect: false },
            { id: 'b', text: '选项B', isCorrect: true },
            { id: 'c', text: '选项C', isCorrect: false },
            { id: 'd', text: '选项D', isCorrect: false }
          ],
          explanation: `这是关于${knowledgePoint}问题的解析。`
        }
      ]
    }
  }
}

// 从AI响应中解析JSON
function parseAIResponse(response: string): Partial<KnowledgePoint> | null {
  try {
    // 尝试提取JSON部分
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    return JSON.parse(response)
  } catch (error) {
    console.error('Parse error:', error)
    return null
  }
}

// POST 生成知识点
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { knowledgePoint, grade, subject } = body
    
    if (!knowledgePoint || !grade || !subject) {
      return NextResponse.json({
        success: false,
        error: '缺少必要参数：knowledgePoint, grade, subject'
      }, { status: 400 })
    }
    
    let knowledgePointData: Omit<KnowledgePoint, 'id' | 'createdAt' | 'updatedAt'>
    let generatedBy = 'AI'
    
    try {
      // 获取用户配置的三要素API密钥
      const keys = getActiveAPIKeys()
      
      if (keys && keys.length > 0) {
        // 找第一个活跃的密钥
        const activeKey = keys.find(k => k.isActive)
        
        if (activeKey) {
          const config: AIKeyConfig = {
            model: activeKey.model,
            baseUrl: activeKey.baseUrl,
            apiKey: activeKey.apiKey,
            name: activeKey.name,
          }
          
          console.log('使用API配置:', { name: config.name, model: config.model, baseUrl: config.baseUrl })
          
          // 生成提示词
          const prompt = GENERATION_PROMPT
            .replace('{knowledgePoint}', knowledgePoint)
            .replace(/{grade}/g, grade)
            .replace('{subject}', subject)
          
          // 调用AI（使用用户配置的三要素）
          const aiResponse = await callAIApiWithConfig(prompt, config)
          
          if (aiResponse) {
            // 解析响应
            const parsed = parseAIResponse(aiResponse)
            
            if (parsed && parsed.skeleton && parsed.explanation) {
              // 创建完整的知识点对象
              knowledgePointData = {
                name: parsed.name || knowledgePoint,
                grade: parsed.grade as any || grade,
                subject: parsed.subject as any || subject,
                tags: parsed.tags || [],
                difficulty: parsed.difficulty || 1,
                skeleton: parsed.skeleton!,
                explanation: parsed.explanation!,
                example: parsed.example || { content: '', type: 'concept' },
                quiz: parsed.quiz || { questions: [] },
                status: 'draft'
              }
              generatedBy = config.name || 'AI'
            } else {
              console.warn('AI生成内容解析失败，使用本地预设')
              throw new Error('AI生成内容解析失败')
            }
          } else {
            console.warn('AI API调用失败，使用本地预设')
            throw new Error('AI API调用失败')
          }
        } else {
          console.warn('没有启用的API密钥，使用本地预设')
          throw new Error('没有启用的API密钥')
        }
      } else {
        console.warn('未配置AI API密钥，使用本地预设')
        throw new Error('未配置AI API密钥')
      }
    } catch (apiError) {
      console.log('API调用失败，使用本地预设:', apiError instanceof Error ? apiError.message : String(apiError))
      
      // 使用本地预设内容
      let presetData: Partial<KnowledgePoint>
      
      // 检查是否有匹配的预设
      const presetKey = knowledgePoint.trim()
      if (PRESET_KNOWLEDGE_POINTS[presetKey]) {
        presetData = PRESET_KNOWLEDGE_POINTS[presetKey]
      } else {
        // 生成通用预设
        presetData = generateGenericPreset(knowledgePoint, grade, subject)
      }
      
      // 创建知识点对象
      knowledgePointData = {
        name: presetData.name || knowledgePoint,
        grade: grade,
        subject: subject,
        tags: presetData.tags || [],
        difficulty: presetData.difficulty || 2,
        skeleton: presetData.skeleton || {
          definition: `${knowledgePoint}的定义`,
          purpose: `学习${knowledgePoint}的意义`,
          relatedTopics: []
        },
        explanation: presetData.explanation || {
          content: `关于${knowledgePoint}的讲解`,
          analogy: `关于${knowledgePoint}的类比`
        },
        example: presetData.example || { content: '', type: 'concept' },
        quiz: presetData.quiz || { questions: [] },
        status: 'draft'
      }
      generatedBy = '本地预设'
    }
    
    // 添加到待审核列表
    addPendingKnowledgePoint({
      prompt: knowledgePoint,
      knowledgePoint: knowledgePointData as KnowledgePoint,
      generatedBy: generatedBy,
    })
    
    return NextResponse.json({
      success: true,
      message: generatedBy === '本地预设' ? '使用本地预设生成知识点，请前往审核' : '知识点生成成功，请前往审核',
      data: knowledgePointData
    })
    
  } catch (error) {
    console.error('Generate API Error:', error)
    return NextResponse.json({
      success: false,
      error: '服务器错误：' + (error as Error).message
    }, { status: 500 })
  }
}
