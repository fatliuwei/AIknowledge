/**
 * 学习路径 API Route
 * GET /api/learning-path - 获取学习路径列表
 * POST /api/learning-path - 生成新的学习路径
 * PUT /api/learning-path - 更新学习进度
 * DELETE /api/learning-path - 删除学习路径
 */

import { NextRequest, NextResponse } from 'next/server'
import { generateLearningPath } from '@/lib/learningPathGenerator'
import {
  saveLearningPath,
  getLearningPath,
  getAllLearningPaths,
  deleteLearningPath,
  getUserProgress,
  saveUserProgress,
  updatePathProgress,
} from '@/lib/learningPathStore'
import type { LearningPathRequest, UserLearningProgress } from '@/types/learningPath'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const pathId = searchParams.get('pathId')
    const userId = searchParams.get('userId')
    
    if (pathId) {
      // 获取单个学习路径
      const learningPath = getLearningPath(pathId)
      
      if (!learningPath) {
        return NextResponse.json(
          { success: false, error: '学习路径不存在' },
          { status: 404 }
        )
      }
      
      // 如果有用户ID，获取用户进度
      let progress = null
      if (userId) {
        progress = getUserProgress(userId, pathId)
      }
      
      return NextResponse.json({
        success: true,
        data: {
          path: learningPath,
          progress,
        },
      })
    }
    
    // 获取所有学习路径
    const paths = getAllLearningPaths()
    
    return NextResponse.json({
      success: true,
      data: {
        paths,
        total: paths.length,
      },
    })
  } catch (error) {
    console.error('获取学习路径失败:', error)
    return NextResponse.json(
      { success: false, error: '获取学习路径失败' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: LearningPathRequest = await request.json()
    const { knowledgePoint } = body
    
    if (!knowledgePoint || !knowledgePoint.trim()) {
      return NextResponse.json(
        { success: false, error: '请输入知识点' },
        { status: 400 }
      )
    }
    
    // 生成学习路径
    const learningPath = await generateLearningPath(body)
    
    // 保存学习路径
    saveLearningPath(learningPath)
    
    return NextResponse.json({
      success: true,
      data: learningPath,
      message: '学习路径生成成功',
    })
  } catch (error) {
    console.error('生成学习路径失败:', error)
    return NextResponse.json(
      { success: false, error: '生成学习路径失败' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { pathId, stepId, completed, score, userId } = body
    
    if (!pathId || !stepId) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数' },
        { status: 400 }
      )
    }
    
    // 更新路径进度
    const updatedPath = updatePathProgress(pathId, stepId, completed, score)
    
    if (!updatedPath) {
      return NextResponse.json(
        { success: false, error: '更新进度失败' },
        { status: 400 }
      )
    }
    
    // 如果有用户ID，更新用户进度
    if (userId) {
      let userProgress = getUserProgress(userId, pathId)
      
      if (!userProgress) {
        userProgress = {
          pathId,
          userId,
          currentStepIndex: 0,
          completedSteps: [],
          stepScores: {},
          totalTimeSpent: 0,
          startedAt: new Date().toISOString(),
          lastAccessedAt: new Date().toISOString(),
        }
      }
      
      if (completed && !userProgress.completedSteps.includes(stepId)) {
        userProgress.completedSteps.push(stepId)
      }
      
      if (score !== undefined) {
        userProgress.stepScores[stepId] = score
      }
      
      userProgress.lastAccessedAt = new Date().toISOString()
      
      // 检查是否全部完成
      if (updatedPath.progress === 100) {
        userProgress.completedAt = new Date().toISOString()
      }
      
      saveUserProgress(userProgress)
    }
    
    return NextResponse.json({
      success: true,
      data: updatedPath,
      message: '进度更新成功',
    })
  } catch (error) {
    console.error('更新学习进度失败:', error)
    return NextResponse.json(
      { success: false, error: '更新学习进度失败' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const pathId = searchParams.get('pathId')
    
    if (!pathId) {
      return NextResponse.json(
        { success: false, error: '缺少路径ID' },
        { status: 400 }
      )
    }
    
    const deleted = deleteLearningPath(pathId)
    
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: '学习路径不存在' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: '学习路径已删除',
    })
  } catch (error) {
    console.error('删除学习路径失败:', error)
    return NextResponse.json(
      { success: false, error: '删除学习路径失败' },
      { status: 500 }
    )
  }
}