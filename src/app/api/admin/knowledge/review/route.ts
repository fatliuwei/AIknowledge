/**
 * 知识点审核 API
 * PUT /api/admin/knowledge/review
 */

import { NextRequest, NextResponse } from 'next/server'
import { approvePendingKnowledge, rejectPendingKnowledge, updateKnowledgePoint } from '@/lib/knowledgeStore'

// PUT 审核知识点
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { pendingId, action, pointId, updates } = body
    
    // 审核待审核知识点
    if (pendingId && action) {
      if (action === 'approve') {
        const success = approvePendingKnowledge(pendingId)
        return NextResponse.json({ success, message: success ? '审核通过' : '审核失败' })
      } else if (action === 'reject') {
        const success = rejectPendingKnowledge(pendingId)
        return NextResponse.json({ success, message: success ? '已拒绝' : '操作失败' })
      }
    }
    
    // 更新已发布的知识点
    if (pointId && updates) {
      const updated = updateKnowledgePoint(pointId, updates)
      return NextResponse.json({ success: !!updated, data: updated })
    }
    
    return NextResponse.json({
      success: false,
      error: '缺少必要参数'
    }, { status: 400 })
    
  } catch (error) {
    console.error('Review API Error:', error)
    return NextResponse.json({
      success: false,
      error: '服务器错误'
    }, { status: 500 })
  }
}
