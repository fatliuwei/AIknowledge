/**
 * 直接添加API密钥测试端点
 * 
 * 正确配置示例（MiniMax）:
 * - 访问地址: https://api.minimax.com
 * - 模型: abab6.5s-chat (文字) 或abab6.5s (图片)
 */

import { NextRequest, NextResponse } from 'next/server'
import { saveAPIKey } from '@/lib/adminStore'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, model, baseUrl, apiKey } = body
    
    console.log('收到添加密钥请求:', { name, model, baseUrl })
    
    // 验证和清理baseUrl
    let cleanBaseUrl = baseUrl?.trim() || ''
    
    // 确保baseUrl格式正确
    if (cleanBaseUrl && !cleanBaseUrl.startsWith('http')) {
      cleanBaseUrl = 'https://' + cleanBaseUrl
    }
    
    // 去除尾部斜杠
    cleanBaseUrl = cleanBaseUrl.replace(/\/+$/, '')
    
    const result = saveAPIKey({
      name,
      model,
      baseUrl: cleanBaseUrl,
      apiKey,
    })
    
    console.log('保存结果:', result)
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('添加密钥失败:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
