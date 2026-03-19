/**
 * 管理员存储系统
 * 管理管理员账户和AI密钥配置
 * 
 * AI密钥管理三要素设计：
 * 1. 模型名称 (model) - 如 claude-3-5-sonnet-20241022、gpt-4o
 * 2. 访问地址 (baseUrl) - API端点地址
 * 3. API密钥 (apiKey) - 调用凭证
 */

import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

// 数据目录
const ADMIN_DIR = path.join(process.cwd(), '.data', 'admin')
const ADMIN_CONFIG_FILE = path.join(ADMIN_DIR, 'admin.json')
const AI_CONFIG_FILE = path.join(ADMIN_DIR, 'ai-config.json')

// 管理员配置
interface AdminConfig {
  passwordHash: string
  salt: string
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

// AI密钥配置
interface AIConfig {
  // AI密钥列表
  apiKeys: APIKeyConfig[]
  updatedAt: string
}

// AI密钥配置 - 三要素
interface APIKeyConfig {
  id: string
  name: string // 显示名称，如"主密钥"、"Claude API"
  // 三要素
  model: string // 模型名称，如 claude-3-5-sonnet-20241022
  baseUrl: string // 访问地址，如 https://api.anthropic.com
  apiKey: string // API密钥
  // 其他配置
  isActive: boolean // 是否启用
  // 统计信息
  usageCount: number // 使用次数
  lastUsedAt?: string // 最近使用时间
  createdAt: string
  updatedAt: string
}

// 确保目录存在
function ensureDir() {
  try {
    if (!fs.existsSync(ADMIN_DIR)) {
      fs.mkdirSync(ADMIN_DIR, { recursive: true })
      console.log('创建目录:', ADMIN_DIR)
    }
  } catch (error) {
    console.error('创建目录失败:', error)
    throw error
  }
}

// 生成盐值
function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex')
}

// 密码哈希
function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex')
}

// 加密API密钥 - 简化版本，不使用加密
function encryptKey(apiKey: string): string {
  return apiKey
}

// 解密API密钥
function decryptKey(encryptedData: string): string {
  return encryptedData
}

// 清理baseUrl，确保格式正确
function cleanBaseUrl(baseUrl: string): string {
  // 去除尾部斜杠
  let cleaned = baseUrl.replace(/\/+$/, '')
  // 去除常见的错误路径后缀
  cleaned = cleaned.replace(/\/anthropic$/, '')
  cleaned = cleaned.replace(/\/v1$/, '')
  cleaned = cleaned.replace(/\/openai$/, '')
  // 确保是完整的域名
  if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
    cleaned = 'https://' + cleaned
  }
  return cleaned
}

/**
 * 初始化管理员账户
 */
export function initAdmin(): void {
  ensureDir()
  
  if (!fs.existsSync(ADMIN_CONFIG_FILE)) {
    const salt = generateSalt()
    const passwordHash = hashPassword('admin123', salt)
    
    const config: AdminConfig = {
      passwordHash,
      salt,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    
    fs.writeFileSync(ADMIN_CONFIG_FILE, JSON.stringify(config, null, 2))
    console.log('管理员账户已初始化，密码: admin123')
  }
  
  if (!fs.existsSync(AI_CONFIG_FILE)) {
    const config: AIConfig = {
      apiKeys: [],
      updatedAt: new Date().toISOString(),
    }
    
    fs.writeFileSync(AI_CONFIG_FILE, JSON.stringify(config, null, 2))
  }
}

/**
 * 验证管理员密码
 */
export function verifyAdminPassword(password: string): boolean {
  try {
    ensureDir()
    initAdmin()
    
    const data = fs.readFileSync(ADMIN_CONFIG_FILE, 'utf-8')
    const config: AdminConfig = JSON.parse(data)
    
    const passwordHash = hashPassword(password, config.salt)
    return passwordHash === config.passwordHash
  } catch (error) {
    console.error('验证管理员密码失败:', error)
    return false
  }
}

/**
 * 修改管理员密码
 */
export function changeAdminPassword(oldPassword: string, newPassword: string): { success: boolean; error?: string } {
  try {
    if (!verifyAdminPassword(oldPassword)) {
      return { success: false, error: '原密码错误' }
    }
    
    if (newPassword.length < 6) {
      return { success: false, error: '新密码长度至少6位' }
    }
    
    const salt = generateSalt()
    const passwordHash = hashPassword(newPassword, salt)
    
    const config: AdminConfig = {
      passwordHash,
      salt,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    
    fs.writeFileSync(ADMIN_CONFIG_FILE, JSON.stringify(config, null, 2))
    
    return { success: true }
  } catch (error) {
    console.error('修改管理员密码失败:', error)
    return { success: false, error: '修改失败' }
  }
}

/**
 * 获取AI配置（完整数据）
 */
function getAIConfigRaw(): AIConfig {
  try {
    ensureDir()
    initAdmin()
    
    // 检查文件是否存在
    if (!fs.existsSync(AI_CONFIG_FILE)) {
      const config: AIConfig = {
        apiKeys: [],
        updatedAt: new Date().toISOString(),
      }
      fs.writeFileSync(AI_CONFIG_FILE, JSON.stringify(config, null, 2))
      console.log('创建AI配置文件:', AI_CONFIG_FILE)
      return config
    }
    
    const data = fs.readFileSync(AI_CONFIG_FILE, 'utf-8')
    const parsed = JSON.parse(data)
    
    // 确保 apiKeys 数组存在
    if (!parsed || !Array.isArray(parsed.apiKeys)) {
      console.log('AI配置文件格式不正确，修复中...')
      const config: AIConfig = {
        apiKeys: [],
        updatedAt: new Date().toISOString(),
      }
      fs.writeFileSync(AI_CONFIG_FILE, JSON.stringify(config, null, 2))
      return config
    }
    
    return parsed
  } catch (error) {
    console.error('获取AI配置失败:', error)
    // 尝试创建新的配置文件
    try {
      const config: AIConfig = {
        apiKeys: [],
        updatedAt: new Date().toISOString(),
      }
      fs.writeFileSync(AI_CONFIG_FILE, JSON.stringify(config, null, 2))
      return config
    } catch (writeError) {
      console.error('创建配置文件失败:', writeError)
      return { apiKeys: [], updatedAt: new Date().toISOString() }
    }
  }
}

/**
 * 保存AI密钥（三要素：模型名称、访问地址、API密钥）
 */
export function saveAPIKey(
  data: {
    name: string
    model: string
    baseUrl: string
    apiKey: string
  }
): { success: boolean; apiKey?: {
  id: string
  name: string
  model: string
  baseUrl: string
  keyPreview: string
  isActive: boolean
  usageCount: number
  createdAt: string
}; error?: string } {
  try {
    ensureDir()
    initAdmin()
    
    const config = getAIConfigRaw()
    
    // 验证三要素
    if (!data.name || !data.model || !data.baseUrl || !data.apiKey) {
      return { success: false, error: '请填写完整的三要素信息（模型名称、访问地址、API密钥）' }
    }
    
    const newKey: APIKeyConfig = {
      id: `key_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      name: data.name,
      model: data.model,
      baseUrl: cleanBaseUrl(data.baseUrl),
      apiKey: encryptKey(data.apiKey),
      isActive: true,
      usageCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    
    config.apiKeys.push(newKey)
    config.updatedAt = new Date().toISOString()
    
    fs.writeFileSync(AI_CONFIG_FILE, JSON.stringify(config, null, 2))
    
    // 返回不包含密钥明文的信息
    const maskedKey = data.apiKey.substring(0, 4) + '****' + data.apiKey.substring(data.apiKey.length - 4)
    const resultKey = { 
      id: newKey.id,
      name: newKey.name,
      model: data.model,
      baseUrl: data.baseUrl,
      keyPreview: maskedKey,
      isActive: newKey.isActive,
      usageCount: newKey.usageCount,
      createdAt: newKey.createdAt,
    }
    return { success: true, apiKey: resultKey }
  } catch (error) {
    console.error('保存AI密钥失败:', error)
    return { success: false, error: '保存失败' }
  }
}

/**
 * 获取AI密钥列表（不含密钥明文）
 */
export function getAPIKeys(): APIKeyConfig[] {
  try {
    const config = getAIConfigRaw()
    
    return config.apiKeys.map(key => {
      const maskedKey = key.apiKey.substring(0, 4) + '****' + key.apiKey.substring(key.apiKey.length - 4)
      return {
        ...key,
        apiKey: maskedKey,
        keyPreview: maskedKey,
      }
    })
  } catch (error) {
    console.error('获取AI密钥列表失败:', error)
    return []
  }
}

/**
 * 获取AI密钥列表（完整数据，用于调用）
 */
export function getAPIKeysForUse(): APIKeyConfig[] {
  try {
    const config = getAIConfigRaw()
    
    // 解密API密钥
    return config.apiKeys.map(key => ({
      ...key,
      apiKey: decryptKey(key.apiKey),
    }))
  } catch (error) {
    console.error('获取AI密钥失败:', error)
    return []
  }
}

/**
 * 更新AI密钥
 */
export function updateAPIKey(
  keyId: string, 
  updates: Partial<Omit<APIKeyConfig, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>>
): { success: boolean; error?: string } {
  try {
    const config = getAIConfigRaw()
    
    const keyIndex = config.apiKeys.findIndex(k => k.id === keyId)
    if (keyIndex === -1) {
      return { success: false, error: '密钥不存在' }
    }
    
    // 如果更新了API密钥，需要加密
    if (updates.apiKey) {
      updates.apiKey = encryptKey(updates.apiKey)
    }
    
    config.apiKeys[keyIndex] = {
      ...config.apiKeys[keyIndex],
      ...updates,
      updatedAt: new Date().toISOString(),
    }
    
    config.updatedAt = new Date().toISOString()
    
    fs.writeFileSync(AI_CONFIG_FILE, JSON.stringify(config, null, 2))
    
    return { success: true }
  } catch (error) {
    console.error('更新AI密钥失败:', error)
    return { success: false, error: '更新失败' }
  }
}

/**
 * 删除AI密钥
 */
export function deleteAPIKey(keyId: string): { success: boolean; error?: string } {
  try {
    const config = getAIConfigRaw()
    
    const keyIndex = config.apiKeys.findIndex(k => k.id === keyId)
    if (keyIndex === -1) {
      return { success: false, error: '密钥不存在' }
    }
    
    config.apiKeys.splice(keyIndex, 1)
    config.updatedAt = new Date().toISOString()
    
    fs.writeFileSync(AI_CONFIG_FILE, JSON.stringify(config, null, 2))
    
    return { success: true }
  } catch (error) {
    console.error('删除AI密钥失败:', error)
    return { success: false, error: '删除失败' }
  }
}

/**
 * 获取活跃的AI密钥
 */
export function getActiveAPIKeys(): APIKeyConfig[] {
  const config = getAIConfigRaw()
  // 解密并清理baseUrl
  return config.apiKeys
    .filter(k => k.isActive)
    .map(key => ({
      ...key,
      baseUrl: cleanBaseUrl(key.baseUrl),
      apiKey: decryptKey(key.apiKey),
    }))
}

/**
 * 增加密钥使用计数
 */
export function incrementUsageCount(keyId: string): void {
  try {
    const config = getAIConfigRaw()
    
    const keyIndex = config.apiKeys.findIndex(k => k.id === keyId)
    if (keyIndex !== -1) {
      config.apiKeys[keyIndex].usageCount++
      config.apiKeys[keyIndex].lastUsedAt = new Date().toISOString()
      config.updatedAt = new Date().toISOString()
      
      fs.writeFileSync(AI_CONFIG_FILE, JSON.stringify(config, null, 2))
    }
  } catch (error) {
    console.error('更新使用计数失败:', error)
  }
}

/**
 * 获取AI密钥配置（公开信息，不包含完整密钥）
 */
export function getAIConfigPublic(): { apiKeys: Omit<APIKeyConfig, 'apiKey'>[], updatedAt: string } {
  const config = getAIConfigRaw()
  return {
    apiKeys: config.apiKeys.map(({ apiKey, ...rest }) => {
      const maskedKey = apiKey.substring(0, 4) + '****' + apiKey.substring(apiKey.length - 4)
      return {
        ...rest,
        keyPreview: maskedKey,
      }
    }),
    updatedAt: config.updatedAt,
  }
}

// 兼容旧API - 已废弃
/** @deprecated 使用 saveAPIKey 代替 */
export function saveAIModel(model: any) {
  return saveAPIKey({
    name: model.name,
    model: model.model,
    baseUrl: model.baseUrl || 'https://api.anthropic.com',
    apiKey: model.apiKey,
  })
}

/** @deprecated 使用 updateAPIKey 代替 */
export function updateAIModel(modelId: string, updates: any) {
  return updateAPIKey(modelId, updates)
}

/** @deprecated 使用 deleteAPIKey 代替 */
export function deleteAIModel(modelId: string) {
  return deleteAPIKey(modelId)
}

/** @deprecated 使用 getActiveAPIKeys 代替 */
export function getActiveAIModels(): APIKeyConfig[] {
  return getActiveAPIKeys()
}

/** @deprecated 使用 getAPIKeys 代替 */
export function getAIConfig() {
  return getAIConfigRaw()
}

/** @deprecated */
export function getAIConfigPublicLegacy() {
  return getAIConfigPublic()
}

/** @deprecated */
export function updateAIConfig() {
  return { success: true }
}
