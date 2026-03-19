/**
 * 缓存管理 API Route
 * GET /api/admin/cache - 获取所有缓存列表
 * DELETE /api/admin/cache - 清空所有缓存
 * DELETE /api/admin/cache?knowledgePoint=xxx - 删除指定缓存
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  getAllCachedContent,
  deleteCache,
  clearAllCache,
  getCacheStats,
} from '@/lib/contentCache'

export async function GET() {
  try {
    const items = getAllCachedContent()
    const stats = getCacheStats()
    
    return NextResponse.json({
      success: true,
      data: {
        items,
        stats,
      },
    })
  } catch (error) {
    console.error('获取缓存列表失败:', error)
    return NextResponse.json(
      { success: false, error: '获取缓存列表失败' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const knowledgePoint = searchParams.get('knowledgePoint')
    
    if (knowledgePoint) {
      // 删除指定缓存
      const deleted = deleteCache(knowledgePoint)
      return NextResponse.json({
        success: deleted,
        message: deleted ? '缓存已删除' : '缓存不存在',
      })
    } else {
      // 清空所有缓存
      const count = clearAllCache()
      return NextResponse.json({
        success: true,
        message: `已清空 ${count} 条缓存`,
      })
    }
  } catch (error) {
    console.error('删除缓存失败:', error)
    return NextResponse.json(
      { success: false, error: '删除缓存失败' },
      { status: 500 }
    )
  }
}