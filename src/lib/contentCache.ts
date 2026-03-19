/**
 * 内容缓存系统
 * 用于缓存AI生成的课程内容，避免重复生成
 */

import fs from 'fs'
import path from 'path'
import type { GenerateResponse } from '@/types'

// 缓存目录
const CACHE_DIR = path.join(process.cwd(), '.cache', 'content')

// 确保缓存目录存在
function ensureCacheDir() {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true })
  }
}

// 生成缓存键（基于知识点的哈希）
function generateCacheKey(knowledgePoint: string): string {
  // 简单的哈希函数
  let hash = 0
  for (let i = 0; i < knowledgePoint.length; i++) {
    const char = knowledgePoint.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // 转换为32位整数
  }
  return `kp_${Math.abs(hash).toString(36)}`
}

// 缓存项接口
interface CacheItem {
  key: string
  knowledgePoint: string
  content: GenerateResponse['data']
  createdAt: string
  updatedAt: string
  hitCount: number
  lastAccessedAt: string
}

// 获取缓存文件路径
function getCacheFilePath(key: string): string {
  return path.join(CACHE_DIR, `${key}.json`)
}

/**
 * 获取缓存内容
 */
export function getCachedContent(knowledgePoint: string): CacheItem | null {
  try {
    ensureCacheDir()
    const key = generateCacheKey(knowledgePoint)
    const filePath = getCacheFilePath(key)
    
    if (!fs.existsSync(filePath)) {
      return null
    }
    
    const data = fs.readFileSync(filePath, 'utf-8')
    const item: CacheItem = JSON.parse(data)
    
    // 更新访问信息
    item.hitCount++
    item.lastAccessedAt = new Date().toISOString()
    fs.writeFileSync(filePath, JSON.stringify(item, null, 2))
    
    return item
  } catch (error) {
    console.error('读取缓存失败:', error)
    return null
  }
}

/**
 * 保存内容到缓存
 */
export function saveToCache(
  knowledgePoint: string,
  content: GenerateResponse['data']
): CacheItem {
  try {
    ensureCacheDir()
    const key = generateCacheKey(knowledgePoint)
    const filePath = getCacheFilePath(key)
    const now = new Date().toISOString()
    
    // 检查是否已存在
    let existingItem: CacheItem | null = null
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8')
      existingItem = JSON.parse(data)
    }
    
    const item: CacheItem = {
      key,
      knowledgePoint,
      content,
      createdAt: existingItem?.createdAt || now,
      updatedAt: now,
      hitCount: existingItem?.hitCount || 0,
      lastAccessedAt: now,
    }
    
    fs.writeFileSync(filePath, JSON.stringify(item, null, 2))
    return item
  } catch (error) {
    console.error('保存缓存失败:', error)
    throw error
  }
}

/**
 * 删除缓存
 */
export function deleteCache(knowledgePoint: string): boolean {
  try {
    ensureCacheDir()
    const key = generateCacheKey(knowledgePoint)
    const filePath = getCacheFilePath(key)
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
      return true
    }
    return false
  } catch (error) {
    console.error('删除缓存失败:', error)
    return false
  }
}

/**
 * 获取所有缓存列表
 */
export function getAllCachedContent(): CacheItem[] {
  try {
    ensureCacheDir()
    const files = fs.readdirSync(CACHE_DIR)
    const items: CacheItem[] = []
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = path.join(CACHE_DIR, file)
        const data = fs.readFileSync(filePath, 'utf-8')
        items.push(JSON.parse(data))
      }
    }
    
    // 按最近访问时间排序
    return items.sort((a, b) => 
      new Date(b.lastAccessedAt).getTime() - new Date(a.lastAccessedAt).getTime()
    )
  } catch (error) {
    console.error('获取缓存列表失败:', error)
    return []
  }
}

/**
 * 清空所有缓存
 */
export function clearAllCache(): number {
  try {
    ensureCacheDir()
    const files = fs.readdirSync(CACHE_DIR)
    let count = 0
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        fs.unlinkSync(path.join(CACHE_DIR, file))
        count++
      }
    }
    
    return count
  } catch (error) {
    console.error('清空缓存失败:', error)
    return 0
  }
}

/**
 * 获取缓存统计信息
 */
export function getCacheStats(): {
  totalItems: number
  totalHits: number
  oldestItem: string | null
  newestItem: string | null
} {
  const items = getAllCachedContent()
  
  if (items.length === 0) {
    return {
      totalItems: 0,
      totalHits: 0,
      oldestItem: null,
      newestItem: null,
    }
  }
  
  const totalHits = items.reduce((sum, item) => sum + item.hitCount, 0)
  const sortedByDate = [...items].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  )
  
  return {
    totalItems: items.length,
    totalHits,
    oldestItem: sortedByDate[0]?.knowledgePoint || null,
    newestItem: sortedByDate[sortedByDate.length - 1]?.knowledgePoint || null,
  }
}