/**
 * 用户数据存储系统
 * 使用文件系统存储用户数据（开发阶段使用）
 * 生产环境应使用数据库
 */

import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

// 用户数据目录
const USERS_DIR = path.join(process.cwd(), '.data', 'users')

// 确保用户目录存在
function ensureUsersDir() {
  if (!fs.existsSync(USERS_DIR)) {
    fs.mkdirSync(USERS_DIR, { recursive: true })
  }
}

// 用户接口
export interface User {
  id: string
  email: string
  username: string
  passwordHash: string
  salt: string
  avatar?: string
  grade?: string
  createdAt: string
  updatedAt: string
  lastLoginAt?: string
  learningStats: {
    totalTopics: number
    totalTime: number // 秒
    completedSteps: number
    correctAnswers: number
    totalAnswers: number
  }
}

// 用户公开信息（不包含敏感数据）
export interface UserPublic {
  id: string
  email: string
  username: string
  avatar?: string
  grade?: string
  createdAt: string
  learningStats: User['learningStats']
}

// 注册请求
export interface RegisterRequest {
  email: string
  username: string
  password: string
  grade?: string
}

// 登录请求
export interface LoginRequest {
  email: string
  password: string
}

// 生成盐值
function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex')
}

// 密码哈希
function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex')
}

// 生成用户ID
function generateUserId(): string {
  return `user_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
}

// 获取用户文件路径
function getUserFilePath(userId: string): string {
  return path.join(USERS_DIR, `${userId}.json`)
}

// 获取邮箱索引文件路径
function getEmailIndexPath(): string {
  return path.join(USERS_DIR, 'email_index.json')
}

// 邮箱索引
interface EmailIndex {
  [email: string]: string // email -> userId
}

// 读取邮箱索引
function readEmailIndex(): EmailIndex {
  try {
    const indexPath = getEmailIndexPath()
    if (fs.existsSync(indexPath)) {
      const data = fs.readFileSync(indexPath, 'utf-8')
      return JSON.parse(data)
    }
  } catch (error) {
    console.error('读取邮箱索引失败:', error)
  }
  return {}
}

// 保存邮箱索引
function saveEmailIndex(index: EmailIndex) {
  try {
    ensureUsersDir()
    const indexPath = getEmailIndexPath()
    fs.writeFileSync(indexPath, JSON.stringify(index, null, 2))
  } catch (error) {
    console.error('保存邮箱索引失败:', error)
  }
}

/**
 * 用户注册
 */
export function registerUser(request: RegisterRequest): { success: boolean; user?: UserPublic; error?: string } {
  try {
    ensureUsersDir()
    
    // 检查邮箱是否已注册
    const emailIndex = readEmailIndex()
    if (emailIndex[request.email]) {
      return { success: false, error: '该邮箱已注册' }
    }
    
    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(request.email)) {
      return { success: false, error: '邮箱格式不正确' }
    }
    
    // 验证密码长度
    if (request.password.length < 6) {
      return { success: false, error: '密码长度至少6位' }
    }
    
    // 验证用户名
    if (request.username.length < 2 || request.username.length > 20) {
      return { success: false, error: '用户名长度2-20位' }
    }
    
    // 创建用户
    const salt = generateSalt()
    const passwordHash = hashPassword(request.password, salt)
    const userId = generateUserId()
    const now = new Date().toISOString()
    
    const user: User = {
      id: userId,
      email: request.email,
      username: request.username,
      passwordHash,
      salt,
      grade: request.grade,
      createdAt: now,
      updatedAt: now,
      learningStats: {
        totalTopics: 0,
        totalTime: 0,
        completedSteps: 0,
        correctAnswers: 0,
        totalAnswers: 0,
      },
    }
    
    // 保存用户数据
    const userFilePath = getUserFilePath(userId)
    fs.writeFileSync(userFilePath, JSON.stringify(user, null, 2))
    
    // 更新邮箱索引
    emailIndex[request.email] = userId
    saveEmailIndex(emailIndex)
    
    // 返回公开信息
    const publicUser = toPublicUser(user)
    return { success: true, user: publicUser }
  } catch (error) {
    console.error('注册失败:', error)
    return { success: false, error: '注册失败，请稍后重试' }
  }
}

/**
 * 用户登录
 */
export function loginUser(request: LoginRequest): { success: boolean; user?: UserPublic; error?: string } {
  try {
    ensureUsersDir()
    
    // 查找用户
    const emailIndex = readEmailIndex()
    const userId = emailIndex[request.email]
    
    if (!userId) {
      return { success: false, error: '邮箱或密码错误' }
    }
    
    // 读取用户数据
    const userFilePath = getUserFilePath(userId)
    if (!fs.existsSync(userFilePath)) {
      return { success: false, error: '用户不存在' }
    }
    
    const userData = fs.readFileSync(userFilePath, 'utf-8')
    const user: User = JSON.parse(userData)
    
    // 验证密码
    const passwordHash = hashPassword(request.password, user.salt)
    if (passwordHash !== user.passwordHash) {
      return { success: false, error: '邮箱或密码错误' }
    }
    
    // 更新最后登录时间
    user.lastLoginAt = new Date().toISOString()
    fs.writeFileSync(userFilePath, JSON.stringify(user, null, 2))
    
    // 返回公开信息
    const publicUser = toPublicUser(user)
    return { success: true, user: publicUser }
  } catch (error) {
    console.error('登录失败:', error)
    return { success: false, error: '登录失败，请稍后重试' }
  }
}

/**
 * 根据ID获取用户
 */
export function getUserById(userId: string): UserPublic | null {
  try {
    ensureUsersDir()
    const userFilePath = getUserFilePath(userId)
    
    if (!fs.existsSync(userFilePath)) {
      return null
    }
    
    const userData = fs.readFileSync(userFilePath, 'utf-8')
    const user: User = JSON.parse(userData)
    return toPublicUser(user)
  } catch (error) {
    console.error('获取用户失败:', error)
    return null
  }
}

/**
 * 更新用户信息
 */
export function updateUser(userId: string, updates: Partial<Pick<User, 'username' | 'grade' | 'avatar'>>): { success: boolean; user?: UserPublic; error?: string } {
  try {
    ensureUsersDir()
    const userFilePath = getUserFilePath(userId)
    
    if (!fs.existsSync(userFilePath)) {
      return { success: false, error: '用户不存在' }
    }
    
    const userData = fs.readFileSync(userFilePath, 'utf-8')
    const user: User = JSON.parse(userData)
    
    // 更新字段
    if (updates.username) user.username = updates.username
    if (updates.grade) user.grade = updates.grade
    if (updates.avatar) user.avatar = updates.avatar
    user.updatedAt = new Date().toISOString()
    
    // 保存
    fs.writeFileSync(userFilePath, JSON.stringify(user, null, 2))
    
    return { success: true, user: toPublicUser(user) }
  } catch (error) {
    console.error('更新用户失败:', error)
    return { success: false, error: '更新失败' }
  }
}

/**
 * 更新学习统计
 */
export function updateLearningStats(
  userId: string,
  stats: Partial<User['learningStats']>
): { success: boolean; error?: string } {
  try {
    ensureUsersDir()
    const userFilePath = getUserFilePath(userId)
    
    if (!fs.existsSync(userFilePath)) {
      return { success: false, error: '用户不存在' }
    }
    
    const userData = fs.readFileSync(userFilePath, 'utf-8')
    const user: User = JSON.parse(userData)
    
    // 更新统计
    if (stats.totalTopics !== undefined) user.learningStats.totalTopics += stats.totalTopics
    if (stats.totalTime !== undefined) user.learningStats.totalTime += stats.totalTime
    if (stats.completedSteps !== undefined) user.learningStats.completedSteps += stats.completedSteps
    if (stats.correctAnswers !== undefined) user.learningStats.correctAnswers += stats.correctAnswers
    if (stats.totalAnswers !== undefined) user.learningStats.totalAnswers += stats.totalAnswers
    
    user.updatedAt = new Date().toISOString()
    
    // 保存
    fs.writeFileSync(userFilePath, JSON.stringify(user, null, 2))
    
    return { success: true }
  } catch (error) {
    console.error('更新学习统计失败:', error)
    return { success: false, error: '更新失败' }
  }
}

/**
 * 获取所有用户（管理员用）
 */
export function getAllUsers(): UserPublic[] {
  try {
    ensureUsersDir()
    const files = fs.readdirSync(USERS_DIR)
    const users: UserPublic[] = []
    
    for (const file of files) {
      if (file.endsWith('.json') && file !== 'email_index.json') {
        const filePath = path.join(USERS_DIR, file)
        const userData = fs.readFileSync(filePath, 'utf-8')
        const user: User = JSON.parse(userData)
        users.push(toPublicUser(user))
      }
    }
    
    return users.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  } catch (error) {
    console.error('获取所有用户失败:', error)
    return []
  }
}

// 转换为公开用户信息
function toPublicUser(user: User): UserPublic {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    avatar: user.avatar,
    grade: user.grade,
    createdAt: user.createdAt,
    learningStats: user.learningStats,
  }
}