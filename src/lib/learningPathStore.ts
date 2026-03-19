/**
 * 学习路径存储系统
 * 管理用户的学习路径和进度
 */

import fs from 'fs'
import path from 'path'
import type { LearningPath, UserLearningProgress } from '@/types/learningPath'

// 存储目录
const PATHS_DIR = path.join(process.cwd(), '.data', 'learning-paths')
const PROGRESS_DIR = path.join(process.cwd(), '.data', 'learning-progress')

// 确保目录存在
function ensureDirs() {
  if (!fs.existsSync(PATHS_DIR)) {
    fs.mkdirSync(PATHS_DIR, { recursive: true })
  }
  if (!fs.existsSync(PROGRESS_DIR)) {
    fs.mkdirSync(PROGRESS_DIR, { recursive: true })
  }
}

/**
 * 保存学习路径
 */
export function saveLearningPath(path: LearningPath): void {
  try {
    ensureDirs()
    const filePath = `${PATHS_DIR}/${path.id}.json`
    fs.writeFileSync(filePath, JSON.stringify(path, null, 2))
  } catch (error) {
    console.error('保存学习路径失败:', error)
    throw error
  }
}

/**
 * 获取学习路径
 */
export function getLearningPath(pathId: string): LearningPath | null {
  try {
    ensureDirs()
    const filePath = `${PATHS_DIR}/${pathId}.json`
    
    if (!fs.existsSync(filePath)) {
      return null
    }
    
    const data = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(data)
  } catch (error) {
    console.error('获取学习路径失败:', error)
    return null
  }
}

/**
 * 获取所有学习路径
 */
export function getAllLearningPaths(): LearningPath[] {
  try {
    ensureDirs()
    const files = fs.readdirSync(PATHS_DIR)
    const paths: LearningPath[] = []
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = `${PATHS_DIR}/${file}`
        const data = fs.readFileSync(filePath, 'utf-8')
        paths.push(JSON.parse(data))
      }
    }
    
    return paths.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  } catch (error) {
    console.error('获取所有学习路径失败:', error)
    return []
  }
}

/**
 * 删除学习路径
 */
export function deleteLearningPath(pathId: string): boolean {
  try {
    ensureDirs()
    const filePath = `${PATHS_DIR}/${pathId}.json`
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
      return true
    }
    
    return false
  } catch (error) {
    console.error('删除学习路径失败:', error)
    return false
  }
}

/**
 * 保存用户学习进度
 */
export function saveUserProgress(progress: UserLearningProgress): void {
  try {
    ensureDirs()
    const filePath = `${PROGRESS_DIR}/${progress.userId}_${progress.pathId}.json`
    fs.writeFileSync(filePath, JSON.stringify(progress, null, 2))
  } catch (error) {
    console.error('保存用户学习进度失败:', error)
    throw error
  }
}

/**
 * 获取用户学习进度
 */
export function getUserProgress(userId: string, pathId: string): UserLearningProgress | null {
  try {
    ensureDirs()
    const filePath = `${PROGRESS_DIR}/${userId}_${pathId}.json`
    
    if (!fs.existsSync(filePath)) {
      return null
    }
    
    const data = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(data)
  } catch (error) {
    console.error('获取用户学习进度失败:', error)
    return null
  }
}

/**
 * 获取用户所有学习进度
 */
export function getUserAllProgress(userId: string): UserLearningProgress[] {
  try {
    ensureDirs()
    const files = fs.readdirSync(PROGRESS_DIR)
    const progresses: UserLearningProgress[] = []
    
    for (const file of files) {
      if (file.startsWith(`${userId}_`) && file.endsWith('.json')) {
        const filePath = `${PROGRESS_DIR}/${file}`
        const data = fs.readFileSync(filePath, 'utf-8')
        progresses.push(JSON.parse(data))
      }
    }
    
    return progresses.sort((a, b) => 
      new Date(b.lastAccessedAt).getTime() - new Date(a.lastAccessedAt).getTime()
    )
  } catch (error) {
    console.error('获取用户所有学习进度失败:', error)
    return []
  }
}

/**
 * 更新学习路径进度
 */
export function updatePathProgress(
  pathId: string,
  stepId: string,
  completed: boolean,
  score?: number
): LearningPath | null {
  try {
    const learningPath = getLearningPath(pathId)
    if (!learningPath) return null
    
    // 更新步骤状态
    const stepIndex = learningPath.steps.findIndex(s => s.id === stepId)
    if (stepIndex === -1) return null
    
    learningPath.steps[stepIndex].completed = completed
    if (score !== undefined) {
      learningPath.steps[stepIndex].score = score
    }
    
    // 计算总进度
    const completedSteps = learningPath.steps.filter(s => s.completed).length
    learningPath.progress = Math.round((completedSteps / learningPath.steps.length) * 100)
    
    learningPath.updatedAt = new Date().toISOString()
    
    // 保存更新
    saveLearningPath(learningPath)
    
    return learningPath
  } catch (error) {
    console.error('更新学习路径进度失败:', error)
    return null
  }
}