/**
 * 知识点管理 API
 * /api/admin/knowledge
 */

import { NextRequest, NextResponse } from 'next/server'
import { 
  getAllKnowledgePoints, 
  getKnowledgePointById, 
  filterKnowledgePoints,
  addKnowledgePoint,
  updateKnowledgePoint,
  deleteKnowledgePoint,
  getKnowledgeStats,
  getPendingKnowledgePoints,
  approvePendingKnowledge,
  rejectPendingKnowledge,
  deletePendingKnowledge
} from '@/lib/knowledgeStore'
import { PRIMARY_MATH_POINTS, PRIMARY_SCIENCE_POINTS } from '@/types/knowledgePoint'

// 初始化知识点数据
const INITIAL_POINTS = [...PRIMARY_MATH_POINTS, ...PRIMARY_SCIENCE_POINTS]

// GET 获取知识点列表
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const action = searchParams.get('action')
    
    // 初始化数据（如果不存在）
    if (typeof window === 'undefined') {
      // 服务端时返回空数组，由客户端初始化
    }
    
    if (action === 'stats') {
      // 获取统计数据
      const stats = getKnowledgeStats()
      return NextResponse.json({ success: true, data: stats })
    }
    
    if (action === 'pending') {
      // 获取待审核列表
      const pending = getPendingKnowledgePoints()
      return NextResponse.json({ success: true, data: pending })
    }
    
    if (action === 'init') {
      // 初始化数据
      const { initKnowledgeBase } = await import('@/lib/knowledgeStore')
      initKnowledgeBase(INITIAL_POINTS)
      return NextResponse.json({ success: true, message: '数据初始化完成' })
    }
    
    // 获取筛选参数
    const grade = searchParams.get('grade') as any || undefined
    const subject = searchParams.get('subject') as any || undefined
    const status = searchParams.get('status') || undefined
    const keyword = searchParams.get('keyword') || undefined
    const id = searchParams.get('id')
    
    if (id) {
      // 获取单个知识点
      const point = getKnowledgePointById(id)
      if (!point) {
        return NextResponse.json({ success: false, error: '知识点不存在' }, { status: 404 })
      }
      return NextResponse.json({ success: true, data: point })
    }
    
    // 筛选知识点
    const points = filterKnowledgePoints({ grade, subject: subject as any, status, keyword })
    return NextResponse.json({ success: true, data: points })
    
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ success: false, error: '服务器错误' }, { status: 500 })
  }
}

// POST 添加知识点
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, grade, subject, tags, difficulty, skeleton, explanation, example, quiz } = body
    
    if (!name || !grade || !subject) {
      return NextResponse.json({ 
        success: false, 
        error: '缺少必要字段' 
      }, { status: 400 })
    }
    
    const newPoint = addKnowledgePoint({
      name,
      grade,
      subject,
      tags: tags || [],
      difficulty: difficulty || 1,
      skeleton: skeleton || { definition: '', purpose: '', relatedTopics: [] },
      explanation: explanation || { content: '', analogy: '' },
      example: example || { content: '', type: 'concept' },
      quiz: quiz || { questions: [] },
      status: 'draft'
    })
    
    return NextResponse.json({ success: true, data: newPoint })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ success: false, error: '服务器错误' }, { status: 500 })
  }
}

// PUT 更新知识点
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, updates } = body
    
    if (!id) {
      return NextResponse.json({ 
        success: false, 
        error: '缺少知识点ID' 
      }, { status: 400 })
    }
    
    const updated = updateKnowledgePoint(id, updates)
    
    if (!updated) {
      return NextResponse.json({ 
        success: false, 
        error: '知识点不存在' 
      }, { status: 404 })
    }
    
    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ success: false, error: '服务器错误' }, { status: 500 })
  }
}

// DELETE 删除知识点
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const id = searchParams.get('id')
    const pendingId = searchParams.get('pendingId')
    
    // 删除待审核
    if (pendingId) {
      const success = deletePendingKnowledge(pendingId)
      return NextResponse.json({ success })
    }
    
    if (!id) {
      return NextResponse.json({ 
        success: false, 
        error: '缺少知识点ID' 
      }, { status: 400 })
    }
    
    const success = deleteKnowledgePoint(id)
    return NextResponse.json({ success })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ success: false, error: '服务器错误' }, { status: 500 })
  }
}
