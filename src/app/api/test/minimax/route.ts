/**
 * MiniMax API 测试端点
 * 参考: https://platform.minimaxi.com/docs/token-plan/quickstart
 * 
 * MiniMax API 认证方式:
 * - Header: Authorization: Bearer $API_KEY
 */

import { NextRequest, NextResponse } from 'next/server'
import { getActiveAPIKeys } from '@/lib/adminStore'

export async function GET(request: NextRequest) {
  try {
    // 获取已配置的密钥
    const keys = getActiveAPIKeys()
    
    if (!keys || keys.length === 0) {
      return NextResponse.json({
        success: false,
        error: '未配置API密钥'
      })
    }

    // 找第一个活跃的密钥
    const activeKey = keys.find(k => k.isActive)
    
    if (!activeKey) {
      return NextResponse.json({
        success: false,
        error: '没有启用的API密钥'
      })
    }

    const config = {
      model: activeKey.model,
      baseUrl: activeKey.baseUrl,
      apiKey: activeKey.apiKey,
    }

    // 测试调用 MiniMax API
    const testPrompt = '你好，请回复"测试成功"'
    
    // 清理baseUrl
    let baseUrl = config.baseUrl.replace(/\/+$/, '')
    const apiPath = '/v1/text/chatcompletion_v2'
    const apiUrl = `${baseUrl}${apiPath}`
    
    console.log('测试MiniMax API:', {
      url: apiUrl,
      model: config.model,
      baseUrl: config.baseUrl,
      apiKeyPrefix: config.apiKey.substring(0, 10)
    })

    // 使用 Authorization: Bearer 方式 (MiniMax官方推荐)
    const response = await fetch(apiUrl, {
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
            content: testPrompt,
          }
        ],
        temperature: 0.7,
      }),
    })

    const responseText = await response.text()
    console.log('MiniMax API 响应:', responseText)
    
    // 检查响应是否成功
    let isSuccess = response.ok
    try {
      const data = JSON.parse(responseText)
      // MiniMax 返回 success: 1 表示成功
      if (data.base_resp && data.base_resp.status_code === 0) {
        isSuccess = true
      }
    } catch (e) {
      // 解析失败，使用HTTP状态码判断
    }
    
    // 返回结果
    return NextResponse.json({
      success: isSuccess,
      status: response.status,
      statusText: response.statusText,
      response: responseText,
      config: {
        model: config.model,
        baseUrl: config.baseUrl,
        keyPreview: config.apiKey.substring(0, 8) + '****'
      }
    })

  } catch (error) {
    console.error('测试失败:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}
