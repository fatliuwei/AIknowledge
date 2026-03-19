/**
 * API密钥存储系统
 * 管理AI API密钥（Claude、OpenAI等）
 */

import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

// API密钥数据目录
const API_KEYS_DIR = path.join(process.cwd(), '.data', 'api-keys')
const ENCRYPTION_KEY_FILE = path.join(API_KEYS_DIR, '.encryption-key')

// 确保目录存在
function ensureDir() {
  if (!fs.existsSync(API_KEYS_DIR)) {
    fs.mkdirSync(API_KEYS_DIR, { recursive: true })
  }
}

// API密钥接口
export interface ApiKeyConfig {
  id: string
  provider: 'claude' | 'openai' | 'other'
  name: string
  encryptedKey: string
  isActive: boolean
  usageCount: number
  lastUsedAt?: string
  createdAt: string
  updatedAt: string
}

// API密钥公开信息（不包含密钥）
export interface ApiKeyPublic {
  id: string
  provider: 'claude' | 'openai' | 'other'
  name: string
  keyPreview: string // 密钥预览（前4后4）
  isActive: boolean
  usageCount: number
  lastUsedAt?: string
  createdAt: string
}

// 获取或创建加密密钥
function getEncryptionKey(): Buffer {
  ensureDir()
  
  if (fs.existsSync(ENCRYPTION_KEY_FILE)) {
    return fs.readFileSync(ENCRYPTION_KEY_FILE)
  }
  
  // 生成新的加密密钥
  const key = crypto.randomBytes(32)
  fs.writeFileSync(ENCRYPTION_KEY_FILE, key)
  return key
}

// 加密API密钥
function encryptKey(apiKey: string): string {
  const key = getEncryptionKey()
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
  
  let encrypted = cipher.update(apiKey, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  return iv.toString('hex') + ':' + encrypted
}

// 解密API密钥
function decryptKey(encryptedData: string): string {
  const key = getEncryptionKey()
  const parts = encryptedData.split(':')
  const iv = Buffer.from(parts[0], 'hex')
  const encrypted = parts[1]
  
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv)
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  
  return decrypted
}

// 生成密钥ID
function generateKeyId(): string {
  return `key_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
}

// 获取密钥文件路径
function getKeyFilePath(keyId: string): string {
  return path.join(API_KEYS_DIR, `${keyId}.json`)
}

// 生成密钥预览
function getKeyPreview(apiKey: string): string {
  if (apiKey.length <= 8) return '****'
  return apiKey.substring(0, 4) + '****' + apiKey.substring(apiKey.length - 4)
}

/**
 * 添加API密钥
 */
export function addApiKey(
  provider: 'claude' | 'openai' | 'other',
  name: string,
  apiKey: string
): { success: boolean; key?: ApiKeyPublic; error?: string } {
  try {
    ensureDir()
    
    // 验证输入
    if (!apiKey || apiKey.length < 10) {
      return { success: false, error: 'API密钥格式不正确' }
    }
    
    if (!name || name.length < 2) {
      return { success: false, error: '名称至少2个字符' }
    }
    
    const keyId = generateKeyId()
    const now = new Date().toISOString()
    
    const config: ApiKeyConfig = {
      id: keyId,
      provider,
      name,
      encryptedKey: encryptKey(apiKey),
      isActive: true,
      usageCount: 0,
      createdAt: now,
      updatedAt: now,
    }
    
    // 保存
    const filePath = getKeyFilePath(keyId)
    fs.writeFileSync(filePath, JSON.stringify(config, null, 2))
    
    return { success: true, key: toPublicKey(config, apiKey) }
  } catch (error) {
    console.error('添加API密钥失败:', error)
    return { success: false, error: '添加失败' }
  }
}

/**
 * 获取所有API密钥
 */
export function getAllApiKeys(): ApiKeyPublic[] {
  try {
    ensureDir()
    const files = fs.readdirSync(API_KEYS_DIR)
    const keys: ApiKeyPublic[] = []
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = path.join(API_KEYS_DIR, file)
        const data = fs.readFileSync(filePath, 'utf-8')
        const config: ApiKeyConfig = JSON.parse(data)
        
        // 解密获取预览
        const apiKey = decryptKey(config.encryptedKey)
        keys.push(toPublicKey(config, apiKey))
      }
    }
    
    return keys.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  } catch (error) {
    console.error('获取API密钥列表失败:', error)
    return []
  }
}

/**
 * 获取指定API密钥（解密）
 */
export function getApiKey(keyId: string): string | null {
  try {
    ensureDir()
    const filePath = getKeyFilePath(keyId)
    
    if (!fs.existsSync(filePath)) {
      return null
    }
    
    const data = fs.readFileSync(filePath, 'utf-8')
    const config: ApiKeyConfig = JSON.parse(data)
    
    if (!config.isActive) {
      return null
    }
    
    // 更新使用次数
    config.usageCount++
    config.lastUsedAt = new Date().toISOString()
    fs.writeFileSync(filePath, JSON.stringify(config, null, 2))
    
    return decryptKey(config.encryptedKey)
  } catch (error) {
    console.error('获取API密钥失败:', error)
    return null
  }
}

/**
 * 获取指定provider的活跃密钥
 */
export function getActiveKeyByProvider(provider: 'claude' | 'openai' | 'other'): string | null {
  try {
    ensureDir()
    const files = fs.readdirSync(API_KEYS_DIR)
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = path.join(API_KEYS_DIR, file)
        const data = fs.readFileSync(filePath, 'utf-8')
        const config: ApiKeyConfig = JSON.parse(data)
        
        if (config.provider === provider && config.isActive) {
          // 更新使用次数
          config.usageCount++
          config.lastUsedAt = new Date().toISOString()
          fs.writeFileSync(filePath, JSON.stringify(config, null, 2))
          
          return decryptKey(config.encryptedKey)
        }
      }
    }
    
    return null
  } catch (error) {
    console.error('获取API密钥失败:', error)
    return null
  }
}

/**
 * 更新API密钥状态
 */
export function updateApiKeyStatus(
  keyId: string,
  isActive: boolean
): { success: boolean; error?: string } {
  try {
    ensureDir()
    const filePath = getKeyFilePath(keyId)
    
    if (!fs.existsSync(filePath)) {
      return { success: false, error: '密钥不存在' }
    }
    
    const data = fs.readFileSync(filePath, 'utf-8')
    const config: ApiKeyConfig = JSON.parse(data)
    
    config.isActive = isActive
    config.updatedAt = new Date().toISOString()
    
    fs.writeFileSync(filePath, JSON.stringify(config, null, 2))
    
    return { success: true }
  } catch (error) {
    console.error('更新API密钥状态失败:', error)
    return { success: false, error: '更新失败' }
  }
}

/**
 * 删除API密钥
 */
export function deleteApiKey(keyId: string): { success: boolean; error?: string } {
  try {
    ensureDir()
    const filePath = getKeyFilePath(keyId)
    
    if (!fs.existsSync(filePath)) {
      return { success: false, error: '密钥不存在' }
    }
    
    fs.unlinkSync(filePath)
    
    return { success: true }
  } catch (error) {
    console.error('删除API密钥失败:', error)
    return { success: false, error: '删除失败' }
  }
}

/**
 * 获取API密钥统计
 */
export function getApiKeyStats(): {
  totalKeys: number
  activeKeys: number
  totalUsage: number
  byProvider: Record<string, number>
} {
  const keys = getAllApiKeys()
  
  const byProvider: Record<string, number> = {}
  let totalUsage = 0
  
  keys.forEach(key => {
    byProvider[key.provider] = (byProvider[key.provider] || 0) + 1
    totalUsage += key.usageCount
  })
  
  return {
    totalKeys: keys.length,
    activeKeys: keys.filter(k => k.isActive).length,
    totalUsage,
    byProvider,
  }
}

// 转换为公开信息
function toPublicKey(config: ApiKeyConfig, apiKey: string): ApiKeyPublic {
  return {
    id: config.id,
    provider: config.provider,
    name: config.name,
    keyPreview: getKeyPreview(apiKey),
    isActive: config.isActive,
    usageCount: config.usageCount,
    lastUsedAt: config.lastUsedAt,
    createdAt: config.createdAt,
  }
}