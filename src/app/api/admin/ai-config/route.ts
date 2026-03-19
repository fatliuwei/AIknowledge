/**
 * AI密钥配置 API
 * 管理AI密钥的三要素：模型名称、访问地址、API密钥
 * 
 * GET /api/admin/ai-config - 获取密钥列表
 * POST /api/admin/ai-config - 添加密钥
 * PUT /api/admin/ai-config - 更新密钥
 * DELETE /api/admin/ai-config - 删除密钥
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  getAPIKeys,
  saveAPIKey,
  updateAPIKey,
  deleteAPIKey,
  getAIConfigPublic,
} from '@/lib/adminStore'

// 获取密钥列表
export async function GET() {
  try {
    const keys = getAPIKeys()
    const publicConfig = getAIConfigPublic()
    
    return NextResponse.json({
      success: true,
      data: {
        keys: publicConfig.apiKeys,
        stats: {
          totalKeys: keys.length,
          activeKeys: keys.filter(k => k.isActive).length,
          totalUsage: keys.reduce((sum, k) => sum + k.usageCount, 0),
        }
      },
    })
  } catch (error) {
    console.error('获取AI密钥失败:', error)
    return NextResponse.json(
      { success: false, error: '获取AI密钥失败' },
      { status: 500 }
    )
  }
}

// 添加新密钥（三要素：模型名称、访问地址、API密钥）
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, model, baseUrl, apiKey } = body
    
    // 验证三要素
    if (!name || !model || !baseUrl || !apiKey) {
      return NextResponse.json(
        { success: false, error: '请填写完整的三要素信息：模型名称、访问地址、API密钥' },
        { status: 400 }
      )
    }
    
    const result = saveAPIKey({
      name,
      model,
      baseUrl,
      apiKey,
    })
    
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'AI密钥添加成功',
    })
  } catch (error) {
    console.error('添加AI密钥失败:', error)
    return NextResponse.json(
      { success: false, error: '添加AI密钥失败' },
      { status: 500 }
    )
  }
}

// 更新或删除密钥
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { keyId, updates, isActive } = body
    
    if (!keyId) {
      return NextResponse.json(
        { success: false, error: '缺少密钥ID' },
        { status: 400 }
      )
    }
    
    // 如果只是切换启用状态
    if (isActive !== undefined) {
      const result = updateAPIKey(keyId, { isActive })
      if (!result.success) {
        return NextResponse.json(
          { success: false, error: result.error },
          { status: 400 }
        )
      }
      return NextResponse.json({ success: true, message: '状态更新成功' })
    }
    
    // 完整更新
    if (updates) {
      const result = updateAPIKey(keyId, updates)
      if (!result.success) {
        return NextResponse.json(
          { success: false, error: result.error },
          { status: 400 }
        )
      }
      return NextResponse.json({ success: true, message: '密钥更新成功' })
    }
    
    return NextResponse.json(
      { success: false, error: '无效的请求' },
      { status: 400 }
    )
  } catch (error) {
    console.error('更新AI密钥失败:', error)
    return NextResponse.json(
      { success: false, error: '更新AI密钥失败' },
      { status: 500 }
    )
  }
}

// 删除密钥
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const keyId = searchParams.get('keyId')
    
    if (!keyId) {
      return NextResponse.json(
        { success: false, error: '缺少密钥ID' },
        { status: 400 }
      )
    }
    
    const result = deleteAPIKey(keyId)
    
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: '密钥删除成功',
    })
  } catch (error) {
    console.error('删除AI密钥失败:', error)
    return NextResponse.json(
      { success: false, error: '删除AI密钥失败' },
      { status: 500 }
    )
  }
}
