/**
 * API密钥管理 API Route
 * GET /api/admin/api-keys - 获取所有API密钥
 * POST /api/admin/api-keys - 添加API密钥
 * PUT /api/admin/api-keys - 更新API密钥状态
 * DELETE /api/admin/api-keys - 删除API密钥
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  getAllApiKeys,
  addApiKey,
  updateApiKeyStatus,
  deleteApiKey,
  getApiKeyStats,
} from '@/lib/apiKeyStore'

export async function GET() {
  try {
    const keys = getAllApiKeys()
    const stats = getApiKeyStats()
    
    return NextResponse.json({
      success: true,
      data: {
        keys,
        stats,
      },
    })
  } catch (error) {
    console.error('获取API密钥列表失败:', error)
    return NextResponse.json(
      { success: false, error: '获取API密钥列表失败' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { provider, name, apiKey } = body
    
    if (!provider || !name || !apiKey) {
      return NextResponse.json(
        { success: false, error: '请填写所有必填字段' },
        { status: 400 }
      )
    }
    
    const result = addApiKey(provider, name, apiKey)
    
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      )
    }
    
    return NextResponse.json({
      success: true,
      key: result.key,
      message: 'API密钥添加成功',
    })
  } catch (error) {
    console.error('添加API密钥失败:', error)
    return NextResponse.json(
      { success: false, error: '添加API密钥失败' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { keyId, isActive } = body
    
    if (!keyId) {
      return NextResponse.json(
        { success: false, error: '缺少密钥ID' },
        { status: 400 }
      )
    }
    
    const result = updateApiKeyStatus(keyId, isActive)
    
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'API密钥状态更新成功',
    })
  } catch (error) {
    console.error('更新API密钥状态失败:', error)
    return NextResponse.json(
      { success: false, error: '更新API密钥状态失败' },
      { status: 500 }
    )
  }
}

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
    
    const result = deleteApiKey(keyId)
    
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'API密钥删除成功',
    })
  } catch (error) {
    console.error('删除API密钥失败:', error)
    return NextResponse.json(
      { success: false, error: '删除API密钥失败' },
      { status: 500 }
    )
  }
}