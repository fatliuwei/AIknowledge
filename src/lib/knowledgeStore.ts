// 知识库存储模块
// 服务器端使用文件系统，客户端使用 localStorage

import { KnowledgePoint, PendingKnowledgePoint, Grade, Subject } from '@/types/knowledgePoint'
import fs from 'fs'
import path from 'path'

const KNOWLEDGE_BASE_KEY = 'knowledge_base'
const PENDING_BASE_KEY = 'pending_knowledge'
const DATA_DIR = path.join(process.cwd(), '.data')
const KNOWLEDGE_FILE = path.join(DATA_DIR, 'knowledge.json')
const PENDING_FILE = path.join(DATA_DIR, 'pending.json')

// 确保数据目录存在
function ensureDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
  } catch (error) {
    console.error('创建数据目录失败:', error)
  }
}

// 服务器端：读取文件
function readFile(filePath: string) {
  try {
    ensureDir()
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8')
      return JSON.parse(data)
    }
  } catch (error) {
    console.error('读取文件失败:', error)
  }
  return null
}

// 服务器端：写入文件
function writeFile(filePath: string, data: any) {
  try {
    ensureDir()
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2))
    return true
  } catch (error) {
    console.error('写入文件失败:', error)
    return false
  }
}

// 初始化知识库
export function initKnowledgeBase(initialPoints: Omit<KnowledgePoint, 'id' | 'createdAt' | 'updatedAt'>[]) {
  if (typeof window !== 'undefined') {
    // 客户端
    const existing = localStorage.getItem(KNOWLEDGE_BASE_KEY)
    if (!existing) {
      // 添加ID和时间戳
      const points = initialPoints.map((point, index) => ({
        ...point,
        id: `kp_${Date.now()}_${index}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      localStorage.setItem(KNOWLEDGE_BASE_KEY, JSON.stringify(points))
    }
  } else {
    // 服务器端
    ensureDir()
    if (!fs.existsSync(KNOWLEDGE_FILE)) {
      const points = initialPoints.map((point, index) => ({
        ...point,
        id: `kp_${Date.now()}_${index}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }))
      writeFile(KNOWLEDGE_FILE, points)
    }
  }
}

// 获取所有知识点
export function getAllKnowledgePoints(): KnowledgePoint[] {
  if (typeof window !== 'undefined') {
    // 客户端
    const data = localStorage.getItem(KNOWLEDGE_BASE_KEY)
    return data ? JSON.parse(data) : []
  } else {
    // 服务器端
    const data = readFile(KNOWLEDGE_FILE)
    return data || []
  }
}

// 根据ID获取知识点
export function getKnowledgePointById(id: string): KnowledgePoint | null {
  const points = getAllKnowledgePoints()
  return points.find(p => p.id === id) || null
}

// 根据条件筛选知识点
export function filterKnowledgePoints(options: {
  grade?: Grade
  subject?: Subject
  status?: string
  keyword?: string
}): KnowledgePoint[] {
  let points = getAllKnowledgePoints()
  
  if (options.grade) {
    points = points.filter(p => p.grade === options.grade)
  }
  
  if (options.subject) {
    points = points.filter(p => p.subject === options.subject)
  }
  
  if (options.status) {
    points = points.filter(p => p.status === options.status)
  }
  
  if (options.keyword) {
    const keyword = options.keyword.toLowerCase()
    points = points.filter(p => 
      p.name.toLowerCase().includes(keyword) ||
      p.tags.some(t => t.toLowerCase().includes(keyword))
    )
  }
  
  return points
}

// 添加知识点
export function addKnowledgePoint(point: Omit<KnowledgePoint, 'id' | 'createdAt' | 'updatedAt'>): KnowledgePoint {
  const points = getAllKnowledgePoints()
  
  const newPoint: KnowledgePoint = {
    ...point,
    id: `kp_${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
  
  points.push(newPoint)
  
  if (typeof window !== 'undefined') {
    // 客户端
    localStorage.setItem(KNOWLEDGE_BASE_KEY, JSON.stringify(points))
  } else {
    // 服务器端
    writeFile(KNOWLEDGE_FILE, points)
  }
  
  return newPoint
}

// 更新知识点
export function updateKnowledgePoint(id: string, updates: Partial<KnowledgePoint>): KnowledgePoint | null {
  const points = getAllKnowledgePoints()
  const index = points.findIndex(p => p.id === id)
  
  if (index === -1) return null
  
  points[index] = {
    ...points[index],
    ...updates,
    updatedAt: new Date().toISOString()
  }
  
  if (typeof window !== 'undefined') {
    // 客户端
    localStorage.setItem(KNOWLEDGE_BASE_KEY, JSON.stringify(points))
  } else {
    // 服务器端
    writeFile(KNOWLEDGE_FILE, points)
  }
  
  return points[index]
}

// 删除知识点
export function deleteKnowledgePoint(id: string): boolean {
  const points = getAllKnowledgePoints()
  const filtered = points.filter(p => p.id !== id)
  
  if (filtered.length === points.length) return false
  
  if (typeof window !== 'undefined') {
    // 客户端
    localStorage.setItem(KNOWLEDGE_BASE_KEY, JSON.stringify(filtered))
  } else {
    // 服务器端
    writeFile(KNOWLEDGE_FILE, filtered)
  }
  
  return true
}

// ===== 待审核知识点管理 =====

// 获取所有待审核知识点
export function getPendingKnowledgePoints(): PendingKnowledgePoint[] {
  if (typeof window !== 'undefined') {
    // 客户端
    const data = localStorage.getItem(PENDING_BASE_KEY)
    return data ? JSON.parse(data) : []
  } else {
    // 服务器端
    const data = readFile(PENDING_FILE)
    return data || []
  }
}

// 添加待审核知识点
export function addPendingKnowledgePoint(pending: Omit<PendingKnowledgePoint, 'id' | 'generatedAt' | 'status'>): PendingKnowledgePoint[] {
  const pendingList = getPendingKnowledgePoints()
  
  const newPending: PendingKnowledgePoint = {
    ...pending,
    id: `pending_${Date.now()}`,
    generatedAt: new Date().toISOString(),
    status: 'pending'
  }
  
  pendingList.push(newPending)
  
  if (typeof window !== 'undefined') {
    // 客户端
    localStorage.setItem(PENDING_BASE_KEY, JSON.stringify(pendingList))
  } else {
    // 服务器端
    writeFile(PENDING_FILE, pendingList)
  }
  
  return pendingList
}

// 审核通过 - 加入知识库
export function approvePendingKnowledge(pendingId: string): boolean {
  const pendingList = getPendingKnowledgePoints()
  const pending = pendingList.find(p => p.id === pendingId)
  
  if (!pending) return false
  
  // 添加到知识库
  addKnowledgePoint(pending.knowledgePoint)
  
  // 更新状态
  const index = pendingList.findIndex(p => p.id === pendingId)
  pendingList[index].status = 'approved'
  pendingList[index].reviewedAt = new Date().toISOString()
  
  if (typeof window !== 'undefined') {
    // 客户端
    localStorage.setItem(PENDING_BASE_KEY, JSON.stringify(pendingList))
  } else {
    // 服务器端
    writeFile(PENDING_FILE, pendingList)
  }
  
  return true
}

// 审核拒绝
export function rejectPendingKnowledge(pendingId: string): boolean {
  const pendingList = getPendingKnowledgePoints()
  const index = pendingList.findIndex(p => p.id === pendingId)
  
  if (index === -1) return false
  
  pendingList[index].status = 'rejected'
  pendingList[index].reviewedAt = new Date().toISOString()
  
  if (typeof window !== 'undefined') {
    // 客户端
    localStorage.setItem(PENDING_BASE_KEY, JSON.stringify(pendingList))
  } else {
    // 服务器端
    writeFile(PENDING_FILE, pendingList)
  }
  
  return true
}

// 删除待审核
export function deletePendingKnowledge(pendingId: string): boolean {
  const pendingList = getPendingKnowledgePoints()
  const filtered = pendingList.filter(p => p.id !== pendingId)
  
  if (filtered.length === pendingList.length) return false
  
  if (typeof window !== 'undefined') {
    // 客户端
    localStorage.setItem(PENDING_BASE_KEY, JSON.stringify(filtered))
  } else {
    // 服务器端
    writeFile(PENDING_FILE, filtered)
  }
  
  return true
}

// 获取统计数据
export function getKnowledgeStats() {
  const points = getAllKnowledgePoints()
  const pending = getPendingKnowledgePoints()
  
  const byGrade: Record<string, number> = {}
  const bySubject: Record<string, number> = {}
  
  points.forEach(p => {
    byGrade[p.grade] = (byGrade[p.grade] || 0) + 1
    bySubject[p.subject] = (bySubject[p.subject] || 0) + 1
  })
  
  return {
    total: points.length,
    published: points.filter(p => p.status === 'published').length,
    draft: points.filter(p => p.status === 'draft').length,
    pendingReview: pending.filter(p => p.status === 'pending').length,
    byGrade,
    bySubject
  }
}
